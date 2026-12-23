// CSV worksheets, so that a reviewer can use any spreadsheet. Everything stays on the local machine.
import { GOALS, measurementContract } from '../demo/core.mjs';
import { RUBRIC, RUBRIC_VERSION } from '../demo/rubric.mjs';

const contentKeys = Object.freeze(['pageType', 'goal', 'suspectedFriction', 'title', 'hypothesis', 'control', 'variant', 'primaryMetric', 'secondaryMetric', 'effort', 'confirmFirst', 'guardrail']);
const scoreKeys = Object.freeze(RUBRIC.map(x => x.key));
export const COLUMNS = Object.freeze(['rowId', ...contentKeys, ...scoreKeys, 'notes']);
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

export function worksheetCsv(corpus) {
  return toCsv([COLUMNS, ...corpus.entries.map(e => [e.rowId, ...contentKeys.map(k => e.content[k]), ...scoreKeys.map(() => ''), ''])]);
}

export function reviewerGuide(corpus) {
  const plan = goal => measurementContract({ context: 'saas', goal, friction: 'clarity', evidence: 'none' });
  const shared = plan(GOALS[0]);
  return [
    '# LiftHarrier evaluation guide', '',
    'Rubric: ' + RUBRIC_VERSION + '. Set: ' + corpus.set + ' (' + corpus.entries.length + ' rows).', '',
    'Score every row alone before you discuss it with another reviewer. Enter 0, 1 or 2 in each of the six score columns. Add a short note whenever a score is 0 or 1. Do not change other columns, and save the file as comma-separated CSV.', '',
    'Some rows are deliberately flawed to check the review itself. They are not marked. Nobody has measured any of these ideas, so score the idea, not whether you expect it to win.', '',
    'Do not enter names, client details or real page data in the notes.', '',
    ...RUBRIC.flatMap(r => ['## ' + r.key, r.question, ...r.anchors.map((a, score) => '- ' + score + ': ' + a), '']),
    '## Measurement plan to use for the measurement score', '',
    ...['denominator', 'secondaryUse', 'exposure', 'window', 'decision'].map(k => '- ' + shared[k]), '',
    ...GOALS.flatMap(goal => ['### Goal: ' + goal, '- Success: ' + plan(goal).numerator, '- Guardrails: ' + plan(goal).guardrails, ''])
  ].join('\n');
}

// Returns scores by row. Fails if the content was edited or any row is incomplete.
export function readWorksheet(text, corpus) {
  const [header, ...rows] = parseCsv(text);
  if (!header || header.length !== COLUMNS.length || header.some((h, i) => h !== COLUMNS[i])) throw Error('INVALID_COLUMNS');
  const expected = new Map(corpus.entries.map(e => [e.rowId, e])), result = new Map(), problems = [];
  for (const row of rows) {
    const cells = Object.fromEntries(COLUMNS.map((c, i) => [c, row[i]])), entry = expected.get(cells.rowId);
    if (row.length !== COLUMNS.length || !entry || result.has(cells.rowId) || contentKeys.some(k => cells[k] !== entry.content[k])) throw Error('WORKSHEET_CONTENT_CHANGED');
    const scores = {};
    for (const key of scoreKeys) {
      if (/^[012]$/.test(cells[key].trim())) scores[key] = Number(cells[key]);
      else problems.push(cells.rowId + ': ' + key + ' must be 0, 1 or 2');
    }
    const notes = cells.notes.trim();
    if (notes.length > 1000) problems.push(cells.rowId + ': note is over 1000 characters');
    if (notes === '' && Object.values(scores).some(s => s < 2)) problems.push(cells.rowId + ': a score below 2 needs a note');
    result.set(cells.rowId, { scores, notes });
  }
  for (const id of expected.keys()) if (!result.has(id)) problems.push(id + ': row is missing');
  if (problems.length) throw Object.assign(Error('WORKSHEET_INCOMPLETE'), { problems });
  return result;
}
