import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOALS, measurementContract } from '../demo/core.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { CONTROLS } from '../evaluation/controls.mjs';
import { basisOf, buildCorpus, rowsOf } from '../evaluation/corpus.mjs';
import { COLUMNS, parseCsv, readWorksheet, reviewerGuide, toCsv, worksheetCsv } from '../evaluation/worksheet.mjs';
import { sameFields } from '../evaluation/csv.mjs';
import { orderFor } from '../evaluation/order.mjs';
import { NOT_THESE_IDEAS, restoreAnswers } from '../evaluation/progress.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { FROZEN, frozenNumber } from '../evaluation/frozen.mjs';
import { POLICY } from '../evaluation/policy.mjs';
import { releaseCheck } from '../evaluation/release.mjs';
import { agreementResult, decide, summarize, weightedKappa } from '../evaluation/summary.mjs';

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
  assert.deepEqual(data.rows, orderFor(core.entries, 'R1').map(({ rowId, content }) => ({ rowId, content })));
  // "reserve" and "control" are ordinary words, so check the exact hidden values instead.
  for (const hidden of ['"flaw"', '"split"', '"kind"', '"group":', '"calibration"', '"reserve"', ...CONTROLS.map(c => c.id), ...Object.values(TEMPLATES).flat().map(t => t.id)]) assert.ok(!page.includes(hidden), hidden);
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

test('exported cells cannot start a spreadsheet formula and read back exactly', () => {
  const active = ['=1+1', '+1', '-1', '@SUM(A1)', ' =1', '\t=1', '\r=1', '\n=1', '\tplain', '\u00a0=1', '\u200b=1', '\uFEFF=1', '\uFF1D1', '\uFF0B1', '\uFF0D1', '\uFF201', '=HYPERLINK("x","y")', "'=1", "''=1", "' @a", '-'];
  const plain = ['', "'", "'quoted'", "it's 2 - 1 = 1", 'a=1', ' plain', 'a@b', '2', "''"];
  for (const value of active) {
    const csv = toCsv([['id', value]]);
    assert.ok(csv.startsWith('"id","\''), JSON.stringify(value));
    assert.deepEqual(parseCsv(csv), [['id', value]]);
  }
  for (const value of plain) assert.equal(toCsv([['id', value]]), '"id","' + value + '"\r\n');
  // Every short mix of the characters that matter is written safely and read back unchanged.
  const alphabet = ["'", '=', '-', ' ', '\t', '\n', '"', ',', 'a'];
  let mixes = [''];
  for (let length = 1; length <= 4; length++) {
    mixes = mixes.flatMap(m => alphabet.map(c => m + c));
    for (const m of mixes) {
      const csv = toCsv([['id', m]]);
      assert.deepEqual(parseCsv(csv), [['id', m]]);
      assert.doesNotMatch(csv.slice('"id","'.length), /^\s*[=+\-@]/);
    }
  }
  // The ideas themselves never need protection, so worksheets hold no stray apostrophes.
  assert.doesNotMatch(worksheetCsv(buildCorpus('full')), /"'/);
  const note = '=1+1, see "row"';
  const rows = parseCsv(sheet(core));
  rows[1][COLUMNS.length - 1] = note;
  assert.equal(readWorksheet(toCsv(rows), core).get(rows[1][0]).notes, note);
});

test('a progress file must match the page field by field', async () => {
  const data = JSON.parse(/id="data">([\s\S]*?)<\/script>/.exec(await reviewPage(core, 'R2'))[1]);
  const restore = rows => restoreAnswers(rows, data, sameFields), good = () => parseCsv(sheet(core, honest));
  const answers = restore(good());
  assert.deepEqual(answers.map(a => Object.values(a.scores).join('')), data.rows.map(({ rowId }) => { const e = core.entries.find(x => x.rowId === rowId); return keys.map(k => honest(e, k)).join(''); }));
  const refused = change => { const rows = good(); change(rows); assert.throws(() => restore(rows), new RegExp(NOT_THESE_IDEAS)); };
  // These headers have the right joined text but the wrong fields.
  refused(rows => { rows[0].splice(0, 2, rows[0][0] + '\n' + rows[0][1]); });
  refused(rows => { rows[0].splice(0, 2, rows[0][0] + '\n' + rows[0][1]); for (const row of rows.slice(1)) row.pop(); });
  refused(rows => { rows[0].push(''); });
  refused(rows => { rows[1].push(''); });
  refused(rows => { rows[1][4] += '.'; });
  refused(rows => { rows[2] = rows[1]; });
  refused(rows => { rows.pop(); });
  refused(rows => { rows[1][COLUMNS.indexOf(keys[0])] = '3'; });
  refused(rows => { rows[1][COLUMNS.length - 1] = 'x'.repeat(1001); });
  refused(rows => { rows.length = 0; });
});

test('paired reviewers get opposite orders of the same ideas', () => {
  const ids = r => orderFor(core.entries, r).map(e => e.rowId), sorted = core.entries.map(e => e.rowId);
  assert.deepEqual(ids('R2'), ids('R1').reverse());
  assert.deepEqual(ids('R4'), ids('R3').reverse());
  assert.notDeepEqual(ids('R3'), ids('R1'));
  assert.notDeepEqual(ids('R3'), ids('R2'));
  for (const r of ['R1', 'R2', 'R3', 'R4']) assert.deepEqual(ids(r).sort(), sorted);
  assert.deepEqual(core.entries.map(e => e.rowId), sorted);
  assert.throws(() => orderFor(core.entries, 'Jane'), /INVALID_REVIEWER/);
  // Any copy can be summarized, whatever its order.
  assert.deepEqual([...readWorksheet(sheet(core), core).keys()], ids('R1'));
});

test('a sheet scored with another rubric or measurement plan is rejected', () => {
  const other = buildCorpus('core', basisOf(RUBRIC.slice(1), [])), contents = c => c.entries.map(e => JSON.stringify(e.content)).sort();
  assert.deepEqual(contents(other), contents(core));
  assert.notEqual(other.digest, core.digest);
  assert.throws(() => readWorksheet(sheet(other), core), /CONTENT_CHANGED/);
});

test('weighted kappa matches hand-worked values', () => {
  assert.equal(weightedKappa([[0, 0], [1, 1], [2, 2]]), 1);
  // Observed disagreement 1/4. Expected 1/2 from equal 0 and 2 use. Kappa = 1 - 0.25 / 0.5.
  assert.equal(weightedKappa([[0, 0], [0, 0], [2, 2], [2, 0]].concat([[0, 2], [2, 2], [0, 0], [2, 2]])), 0.5);
  assert.equal(weightedKappa([[0, 2], [2, 0]]), -1);
  assert.equal(weightedKappa([[2, 2], [2, 2]]), null);
  assert.equal(weightedKappa([]), null);
});

test('the scoring set is frozen: a change needs a new entry, and old entries stay', () => {
  const newest = FROZEN.at(-1);
  // If this fails on purpose, add the next number with today's date. Never edit or remove an entry.
  assert.deepEqual([buildCorpus('core').digest, buildCorpus('full').digest], [newest.core, newest.full]);
  assert.deepEqual(FROZEN.map(f => f.number), FROZEN.map((_, i) => i + 1));
  assert.equal(FROZEN[0].core, 'c52632af31beae889750559256c4215375f06aa43d267a4586b177bf4e7c444d');
  assert.equal(frozenNumber(buildCorpus('full')), newest.number);
  assert.equal(frozenNumber(buildCorpus('core', basisOf(RUBRIC.slice(1), []))), null);
});

test('changing only hidden labels or the scoring policy breaks the freeze and rejects finished sheets', () => {
  const plans = GOALS.map(goal => measurementContract({ context: 'saas', goal, friction: 'clarity', evidence: 'none' }));
  const basis = policy => basisOf(RUBRIC, plans, policy), own = buildCorpus('core', basis(POLICY)), done = sheet(own, honest);
  const relabel = (kind, change) => { const rows = rowsOf('core'), at = rows.findIndex(r => r.kind === kind); rows[at] = { ...rows[at], ...change }; return buildCorpus('core', basis(POLICY), rows); };
  assert.equal(readWorksheet(done, buildCorpus('core', basis(POLICY), rowsOf('core'))).size, own.entries.length);
  const changed = {
    split: relabel('template', { split: 'reserve' }), group: relabel('template', { group: 'clarity/other' }), kind: relabel('template', { kind: 'control', flaw: 'risk' }),
    flaw: relabel('control', { flaw: 'risk' }),
    controls: buildCorpus('core', basis({ ...POLICY, controls: { ...POLICY.controls, mostMissed: 2 } })),
    agreement: buildCorpus('core', basis({ ...POLICY, agreement: { ...POLICY.agreement, kappa: 0.4 } })),
    release: buildCorpus('core', basis({ ...POLICY, releaseRequires: 'review-finished' })),
    order: buildCorpus('core', basis(POLICY), rowsOf('core').reverse())
  };
  for (const [name, corpus] of Object.entries(changed)) {
    assert.deepEqual(corpus.entries.map(e => JSON.stringify(e.content)).sort(), own.entries.map(e => JSON.stringify(e.content)).sort(), name);
    assert.notEqual(corpus.digest, own.digest, name);
    assert.throws(() => readWorksheet(done, corpus), /CONTENT_CHANGED/, name);
  }
  const rows = rowsOf('core'); rows[0] = { ...rows[0], split: 'reserve' };
  assert.equal(frozenNumber(buildCorpus('core', undefined, rows)), null);
});

test('the release check separates a finished review from accepted templates', () => {
  const read = (scoreFor, edit = x => x) => readWorksheet(edit(sheet(core, scoreFor)), core), pair = (a, b) => new Map([['R1', a], ['R2', b]]);
  const good = read(honest), all = Object.values(TEMPLATES).flat().length, target = 'clarity/cta-copy';
  const accepted = releaseCheck(core, pair(good, good));
  assert.deepEqual([accepted.reviewComplete, accepted.qualityMet, accepted.open, accepted.accepted.length, accepted.notAccepted], [true, true, [], all, []]);

  // Both reviewers reject everything: the review is finished, and nothing may ship.
  const zero = releaseCheck(core, pair(read(() => 0), read(() => 0)));
  assert.deepEqual([zero.reviewComplete, zero.qualityMet, zero.accepted, zero.notAccepted.length], [true, false, [], all]);
  assert.ok(zero.notAccepted.every(t => t.decision === 'reject'));
  // One template that needs revision is enough to fail.
  const revise = read((e, k) => e.group === target && k === 'goalFit' ? 1 : honest(e, k));
  const one = releaseCheck(core, pair(revise, revise));
  assert.deepEqual([one.reviewComplete, one.qualityMet, one.notAccepted], [true, false, [{ templateId: target, decision: 'revise' }]]);

  const blocked = (result, reason) => { assert.equal(result.reviewComplete, false); assert.equal(result.qualityMet, false); assert.ok(result.open.some(o => o.startsWith(reason)), reason + ' ' + result.open); };
  blocked(releaseCheck(core, new Map([['R1', good]])), 'TOO_FEW_REVIEWERS');
  blocked(releaseCheck(core, pair(good, read(() => 2))), 'CONTROLS_MISSED R2');
  blocked(releaseCheck(core, pair(good, read((e, k) => k === 'risk' && e.kind === 'template' ? 1 : honest(e, k)))), 'LOW_AGREEMENT risk');
  const loose = buildCorpus('core', basisOf(RUBRIC, [])), looseSheet = readWorksheet(sheet(loose, honest), loose);
  blocked(releaseCheck(loose, pair(looseSheet, looseSheet)), 'SET_NOT_FROZEN');

  // A row 2 points apart needs a discussion, and only such a row may change, with a new reason.
  const low = read((e, k) => e.group === target && k === 'risk' ? 0 : honest(e, k)), row = core.entries.find(e => e.group === target).rowId;
  blocked(releaseCheck(core, pair(good, low)), 'NOT_RESOLVED ' + row);
  const noted = (scores, id, notes) => new Map([...scores].map(([key, value]) => [key, key === id ? { ...value, notes } : value]));
  blocked(releaseCheck(core, pair(good, low), pair(good, good)), 'CHANGE_NOT_EXPLAINED R2 ' + row);
  const settled = releaseCheck(core, pair(good, low), pair(good, noted(good, row, 'Discussed: the risk is covered by the guardrail')));
  assert.deepEqual([settled.reviewComplete, settled.qualityMet], [true, true]);
  blocked(releaseCheck(core, pair(revise, revise), pair(good, good)), 'CHANGED_WITHOUT_DISCUSSION R1');
  assert.throws(() => releaseCheck(core, pair(good, good), new Map([['R1', good]])), /REVIEWERS_DIFFER/);
});

test('agreement limits are fixed before scoring', () => {
  assert.deepEqual(POLICY.agreement, { kappa: 0.6, exact: 0.9 });
  assert.deepEqual([[0.7, 0.6], [0.7, 0.599], [0.9, 0], [0.9, null], [0.899, null]].map(([e, k]) => agreementResult(e, k)), ['enough', 'low', 'enough', 'enough', 'low']);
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
    assert.equal(await readFile(join(out, 'worksheet-R2.csv'), 'utf8'), worksheetCsv(core, 'R2'));
    assert.equal(await readFile(join(out, 'review-R2.html'), 'utf8'), await reviewPage(core, 'R2'));
    assert.deepEqual((await readdir(out)).sort(), ['GUIDE.md', 'review-R1.html', 'review-R2.html', 'worksheet-R1.csv', 'worksheet-R2.csv']);
    assert.equal(spawnSync(process.execPath, [cli, 'build', 'core', join(temp, 'one'), '1']).status, 1);
    assert.equal(spawnSync(process.execPath, [cli, 'build', 'core', out]).status, 1);
    const blank = spawnSync(process.execPath, [cli, 'summarize', 'core', 'R1=' + join(out, 'worksheet-R1.csv')], { encoding: 'utf8' });
    assert.equal(blank.status, 1);
    assert.match(blank.stderr, /R1: WORKSHEET_INCOMPLETE/);
    await writeFile(join(out, 'done.csv'), sheet(core, honest));
    await writeFile(join(out, 'zero.csv'), sheet(core, () => 0));
    const release = (...sheets) => spawnSync(process.execPath, [cli, 'release', 'core', ...sheets.map(([id, name]) => id + '=' + join(out, name))], { encoding: 'utf8' });
    assert.equal(release(['R1', 'done.csv'], ['R2', 'done.csv']).status, 0);
    const rejected = release(['R1', 'zero.csv'], ['R2', 'zero.csv']);
    assert.equal(rejected.status, 1); assert.equal(JSON.parse(rejected.stdout).reviewComplete, true);
    assert.match(JSON.parse(release(['R1', 'zero.csv'], ['R2', 'zero.csv'], ['R1-final', 'done.csv'], ['R2-final', 'done.csv']).stdout).open[0], /CHANGED_WITHOUT_DISCUSSION/);
    assert.match(release(['R1', 'done.csv'], ['R3-final', 'done.csv']).stderr, /Usage/);
    assert.equal(JSON.parse(execFileSync(process.execPath, [cli, 'summarize', 'core', 'R1=' + join(out, 'done.csv')], { encoding: 'utf8' })).controlCheck[0].result, 'ok');
  } finally { await rm(temp, { recursive: true, force: true }); }
});
