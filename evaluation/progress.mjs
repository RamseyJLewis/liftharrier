// Reading a progress file. Also inlined into the review page, so it must stay free of imports.
export const MAX_NOTE = 1000;
export const NOT_THESE_IDEAS = 'NOT_THESE_IDEAS';

// rows: a parsed CSV. data: what the review page holds. Returns answers in the page's own order,
// or throws if any part does not belong to exactly these ideas.
export function restoreAnswers(rows, data, sameFields) {
  const reject = () => { throw Error(NOT_THESE_IDEAS); };
  const [header, ...body] = rows, scoreKeys = data.rubric.map(r => r.key), restored = new Map();
  if (!header || !sameFields(header, data.columns) || body.length !== data.rows.length) reject();
  const known = new Map(data.rows.map(r => [r.rowId, r])), firstScore = 1 + data.contentKeys.length;
  for (const cells of body) {
    const row = known.get(cells[0]);
    if (!row || restored.has(row.rowId) || cells.length !== data.columns.length) reject();
    if (!sameFields(cells.slice(1, firstScore), data.contentKeys.map(k => row.content[k]))) reject();
    const scores = cells.slice(firstScore, -1).map(v => v.trim()), notes = cells.at(-1);
    if (scores.some(s => !/^[012]?$/.test(s)) || notes.length > MAX_NOTE) reject();
    restored.set(row.rowId, { scores: Object.fromEntries(scoreKeys.map((k, i) => [k, scores[i]])), notes });
  }
  return data.rows.map(r => restored.get(r.rowId));
}
