import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOALS, measurementContract } from '../demo/core.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { CONTROLS } from '../evaluation/controls.mjs';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { COLUMNS, parseCsv, readWorksheet, reviewerGuide, toCsv, worksheetCsv } from '../evaluation/worksheet.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { decide, summarize, weightedKappa } from '../evaluation/summary.mjs';

const keys = RUBRIC.map(r => r.key), core = buildCorpus('core');
// Synthetic scores for testing the tool. These are not human judgments.
function sheet(corpus, scoreFor = () => 2) {
  const [header, ...rows] = parseCsv(worksheetCsv(corpus));
  return toCsv([header, ...rows.map(row => {
    const entry = corpus.entries.find(e => e.rowId === row[0]), scores = keys.map(k => scoreFor(entry, k));
    return [...row.slice(0, COLUMNS.indexOf(keys[0])), ...scores, scores.some(s => s < 2) ? 'Needs work, "see" row' : ''];
  })]);
}
const honest = (entry, key) => entry.flaw === key ? 0 : 2;

test('full set covers 81 ideas and core set covers each template once, both with six controls', () => {
  const full = buildCorpus('full'), templates = Object.values(TEMPLATES).flat().length;
  assert.deepEqual(full, buildCorpus('full'));
  assert.equal(full.entries.filter(e => e.kind === 'template').length, 81);
  assert.equal(core.entries.filter(e => e.kind === 'template').length, templates);
  for (const corpus of [core, full]) {
    assert.deepEqual(corpus.entries.filter(e => e.kind === 'control').map(e => e.flaw).sort(), [...keys].sort());
    for (const e of corpus.entries.filter(e => e.kind === 'template')) assert.ok(['calibration', 'reserve'].includes(e.split));
  }
  // No template may be in both halves.
  const splits = new Map();
  for (const e of full.entries) { splits.set(e.group, (splits.get(e.group) ?? new Set()).add(e.split)); }
  assert.ok([...splits.values()].every(s => s.size === 1));
  assert.throws(() => buildCorpus('other'), /INVALID_SET/);
});

test('reviewer files do not reveal controls, templates or the split', () => {
  for (const text of [worksheetCsv(core), ...core.entries.map(e => e.rowId)]) {
    for (const hidden of ['calibration', 'reserve', ...CONTROLS.map(c => c.id), ...Object.values(TEMPLATES).flat().map(t => t.id)]) assert.doesNotMatch(text, new RegExp('\\b' + hidden + '\\b'));
  }
  const guide = reviewerGuide(core);
  for (const r of RUBRIC) { assert.equal(r.anchors.length, 3); for (const a of r.anchors) assert.ok(guide.includes(a)); }
  // Reviewers need the measurement plan to score that dimension.
  for (const goal of GOALS) assert.ok(guide.includes(measurementContract({ context: 'saas', goal, friction: 'clarity', evidence: 'none' }).numerator));
});

test('review page is self-contained, runs only its own code and reveals nothing hidden', async () => {
  const page = await reviewPage(core), sha = text => 'sha256-' + createHash('sha256').update(text).digest('base64');
  assert.doesNotMatch(page, /\{\{[A-Z_]+\}\}/);
  const style = /<style>([\s\S]*?)<\/style>/.exec(page)[1], script = /<script>([\s\S]*?)<\/script>/.exec(page)[1];
  assert.ok(page.includes(`default-src 'none'; style-src '${sha(style)}'; script-src '${sha(script)}'`));
  assert.doesNotMatch(page, /https?:|\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML|<(?:link|img|iframe)\b/);
  const data = JSON.parse(/id="data">([\s\S]*?)<\/script>/.exec(page)[1]);
  assert.deepEqual(data.rows, core.entries.map(({ rowId, content }) => ({ rowId, content })));
  // "reserve" and "control" are ordinary words, so check the exact hidden values instead.
  for (const hidden of ['"flaw"', '"split"', '"kind"', '"group"', '"calibration"', '"reserve"', ...CONTROLS.map(c => c.id), ...Object.values(TEMPLATES).flat().map(t => t.id)]) assert.ok(!page.includes(hidden), hidden);
});

test('worksheet survives a spreadsheet round trip and rejects changed or incomplete content', () => {
  assert.equal(readWorksheet('\uFEFF' + sheet(core, honest).replaceAll('\r\n', '\n'), core).size, core.entries.length);
  const incomplete = pattern => error => error.message === 'WORKSHEET_INCOMPLETE' && error.problems.some(p => pattern.test(p));
  assert.throws(() => readWorksheet(worksheetCsv(core), core), incomplete(/must be 0, 1 or 2/));
  assert.throws(() => readWorksheet(sheet(core, () => 3), core), incomplete(/must be 0, 1 or 2/));
  assert.throws(() => readWorksheet(sheet(core, () => 1).replaceAll('"Needs work, ""see"" row"', '""'), core), incomplete(/needs a note/));
  const lines = sheet(core).trimEnd().split('\r\n');
  assert.throws(() => readWorksheet(lines.slice(0, -1).join('\r\n'), core), incomplete(/row is missing/));
  assert.throws(() => readWorksheet([...lines, lines.at(-1)].join('\r\n'), core), /CONTENT_CHANGED/);
  assert.throws(() => readWorksheet(sheet(core).replace('may improve', 'will improve'), core), /CONTENT_CHANGED/);
  assert.throws(() => readWorksheet(sheet(core).replace('"rowId"', '"id"'), core), /INVALID_COLUMNS/);
  assert.throws(() => parseCsv('"open'), /INVALID_CSV/);
  assert.throws(() => parseCsv('"a"b,c'), /INVALID_CSV/);
  assert.deepEqual(parseCsv('a,"b ""c"", d"\r\n"",e'), [['a', 'b "c", d'], ['', 'e']]);
});

test('weighted kappa matches hand-worked values', () => {
  assert.equal(weightedKappa([[0, 0], [1, 1], [2, 2]]), 1);
  // Observed disagreement 1/4. Expected 1/2 from equal 0 and 2 use. Kappa = 1 - 0.25 / 0.5.
  assert.equal(weightedKappa([[0, 0], [0, 0], [2, 2], [2, 0]].concat([[0, 2], [2, 2], [0, 0], [2, 2]])), 0.5);
  assert.equal(weightedKappa([[0, 2], [2, 0]]), -1);
  assert.equal(weightedKappa([[2, 2], [2, 2]]), null);
  assert.equal(weightedKappa([]), null);
});

test('decision rule treats a wide disagreement as unresolved', () => {
  const s = (value, change = {}) => ({ ...Object.fromEntries(keys.map(k => [k, value])), ...change });
  assert.equal(decide([s(2), s(2)]), 'accept');
  assert.equal(decide([s(2), s(2, { risk: 1 })]), 'revise');
  assert.equal(decide([s(2, { risk: 0 }), s(2, { risk: 1 })]), 'reject');
  assert.equal(decide([s(2, { risk: 0 }), s(2)]), 'discuss');
});

test('summary counts templates, checks controls and gives no overall score', () => {
  const full = buildCorpus('full'), target = 'clarity/cta-copy';
  const strict = (e, k) => e.group === target && k === 'goalFit' ? 1 : honest(e, k);
  const read = f => readWorksheet(sheet(full, f), full);
  const result = summarize(full, new Map([['R1', read(honest)], ['R2', read(strict)], ['R3', read(() => 2)]]));
  assert.equal(result.templates.length, Object.values(TEMPLATES).flat().length);
  assert.equal(result.templates.find(t => t.templateId === target).decision, 'revise');
  assert.equal(result.templates.filter(t => t.decision !== 'accept').length, 1);
  assert.equal(result.totals.calibration.templates + result.totals.reserve.templates, result.templates.length);
  assert.deepEqual(result.controlCheck.map(c => c.result), ['ok', 'ok', 'recalibrate']);
  assert.equal(result.dimensions.goalFit.agreement.length, 3);
  assert.equal(result.dimensions.risk.agreement[0].weightedKappa, null);
  assert.ok(!Object.keys(result).some(k => /score|grade|overall/i.test(k)));
  const single = summarize(full, new Map([['R1', read(honest)]]));
  assert.equal(single.agreementAvailable, false);
  assert.throws(() => summarize(full, new Map([['Jane', read(honest)]])), /INVALID_REVIEWERS/);
  assert.throws(() => summarize(full, new Map()), /INVALID_REVIEWERS/);
});

test('command line builds, refuses to overwrite, and summarizes', async () => {
  const cli = fileURLToPath(new URL('../scripts/evaluation.mjs', import.meta.url)), temp = await mkdtemp(join(tmpdir(), 'lift-eval-'));
  try {
    const out = join(temp, 'review');
    execFileSync(process.execPath, [cli, 'build', 'core', out]);
    assert.equal(await readFile(join(out, 'worksheet.csv'), 'utf8'), worksheetCsv(core));
    assert.equal(await readFile(join(out, 'review.html'), 'utf8'), await reviewPage(core));
    assert.equal(spawnSync(process.execPath, [cli, 'build', 'core', out]).status, 1);
    const blank = spawnSync(process.execPath, [cli, 'summarize', 'core', 'R1=' + join(out, 'worksheet.csv')], { encoding: 'utf8' });
    assert.equal(blank.status, 1);
    assert.match(blank.stderr, /R1: WORKSHEET_INCOMPLETE/);
    await writeFile(join(out, 'done.csv'), sheet(core, honest));
    assert.equal(JSON.parse(execFileSync(process.execPath, [cli, 'summarize', 'core', 'R1=' + join(out, 'done.csv')], { encoding: 'utf8' })).controlCheck[0].result, 'ok');
  } finally { await rm(temp, { recursive: true, force: true }); }
});
