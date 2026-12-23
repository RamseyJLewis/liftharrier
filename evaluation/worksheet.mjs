// CSV worksheets, so that a reviewer can use any spreadsheet. Everything stays on the local machine.
import { GOALS, measurementContract } from '../demo/core.mjs';
import { RUBRIC, RUBRIC_VERSION } from '../demo/rubric.mjs';
import { parseCsv, sameFields, toCsv } from './csv.mjs';
import { orderFor } from './order.mjs';
import { MAX_NOTE } from './progress.mjs';

export { parseCsv, toCsv };

export const contentKeys = Object.freeze(['pageType', 'goal', 'suspectedFriction', 'title', 'hypothesis', 'control', 'variant', 'primaryMetric', 'secondaryMetric', 'effort', 'reasonCheck', 'confirmFirst', 'guardrail']);
const scoreKeys = Object.freeze(RUBRIC.map(x => x.key));
export const COLUMNS = Object.freeze(['rowId', ...contentKeys, ...scoreKeys, 'notes']);
export function worksheetCsv(corpus, reviewer = 'R1') {
  return toCsv([COLUMNS, ...orderFor(corpus.entries, reviewer).map(e => [e.rowId, ...contentKeys.map(k => e.content[k]), ...scoreKeys.map(() => ''), ''])]);
}

const plan = goal => measurementContract({ context: 'saas', goal, friction: 'clarity', evidence: 'none' });
const shared = plan(GOALS[0]);
const sharedKeys = ['denominator', 'secondaryUse', 'exposure', 'window', 'reasonCheck', 'decision'];

// The same plan text for the guide and the review page.
export const measurementNotes = goal => ['Success: ' + plan(goal).numerator, 'Guardrails: ' + plan(goal).guardrails, ...sharedKeys.map(k => shared[k])];

export function reviewerGuide(corpus) {
  return [
    '# LiftHarrier evaluation guide', '',
    'Rubric: ' + RUBRIC_VERSION + '. Set: ' + corpus.set + ' (' + corpus.entries.length + ' rows).', '',
    'Score every row alone before you discuss it with another reviewer. Keep the given order, because each reviewer has a different one, and take breaks. Enter 0, 1 or 2 in each of the six score columns. Add a short note whenever a score is 0 or 1. Do not change other columns or start a note with =, +, - or @, and save the file as comma-separated CSV.', '',
    'Some rows are deliberately flawed to check the review itself. They are not marked. Nobody has measured any of these ideas, so score the idea, not whether you expect it to win.', '',
    'Do not enter names, client details or real page data in the notes.', '',
    ...RUBRIC.flatMap(r => ['## ' + r.key, r.question, ...r.anchors.map((a, score) => '- ' + score + ': ' + a), '']),
    '## Measurement plan to use for the measurement score', '',
    ...sharedKeys.map(k => '- ' + shared[k]), '',
    ...GOALS.flatMap(goal => ['### Goal: ' + goal, '- Success: ' + plan(goal).numerator, '- Guardrails: ' + plan(goal).guardrails, ''])
  ].join('\n');
}

// Returns scores by row. Fails if the content was edited or any row is incomplete.
export function readWorksheet(text, corpus) {
  const [header, ...rows] = parseCsv(text);
  if (!header || !sameFields(header, COLUMNS)) throw Error('INVALID_COLUMNS');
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
    if (notes.length > MAX_NOTE) problems.push(cells.rowId + ': note is over ' + MAX_NOTE + ' characters');
    if (notes === '' && Object.values(scores).some(s => s < 2)) problems.push(cells.rowId + ': a score below 2 needs a note');
    result.set(cells.rowId, { scores, notes });
  }
  for (const id of expected.keys()) if (!result.has(id)) problems.push(id + ': row is missing');
  if (problems.length) throw Object.assign(Error('WORKSHEET_INCOMPLETE'), { problems });
  return result;
}
