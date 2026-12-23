// Plain CSV reading and writing. Also inlined into the review page, so it must stay free of imports.
const MAX_CSV = 1_000_000;

const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
export const toCsv = rows => rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';

export function parseCsv(text) {
  if (typeof text !== 'string' || text.length > MAX_CSV) throw Error('INVALID_CSV');
  const source = text.replace(/^\uFEFF/, ''), rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  const endCell = () => { row.push(cell); cell = ''; closed = false; };
  const endRow = () => { endCell(); rows.push(row); row = []; };
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === ',') endCell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && source[i + 1] === '\n') i++; endRow(); }
    else if (c === '"' && cell === '' && !closed) quoted = true;
    else if (c === '"' || closed) throw Error('INVALID_CSV');
    else cell += c;
  }
  if (quoted) throw Error('INVALID_CSV');
  if (cell !== '' || row.length || closed) endRow();
  return rows.filter(r => r.some(x => x !== ''));
}

