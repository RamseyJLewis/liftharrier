// Completes the generated review page in a real browser, then feeds the result to the importer.
// The scores are synthetic and are not human judgments.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBrowserChecks } from './browser-harness.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { readWorksheet } from '../evaluation/worksheet.mjs';

const corpus = buildCorpus('core'), total = corpus.entries.length, keys = RUBRIC.map(r => r.key);
const temp = await mkdtemp(join(tmpdir(), 'lift-review-'));
const build = async folder => { await mkdir(folder); await writeFile(join(folder, 'index.html'), await reviewPage(corpus)); };
try {
  await runBrowserChecks(async b => {
    const status = () => b.read('#status'), title = () => b.read('#title');
    assert.equal(await b.read('#progressText'), '0 of ' + total + ' ideas complete');
    assert.equal(await title(), corpus.entries[0].content.title);
    assert.equal(await b.disabled('#previous'), true);
    assert.equal(await b.disabled('#finish'), true);
    await b.accessible('review start, desktop');

    // Score the first idea with real keys, then check the note rule.
    await b.focus('#' + keys[0] + '0'); await b.keyboard(' ');
    assert.equal(await b.evaluate('return document.getElementById(arguments[0]).checked', keys[0] + '0'), true);
    for (const key of keys.slice(1)) await b.click('#' + key + '2');
    assert.match(await b.read('#open'), /Still needed for this idea: Note\./);
    assert.match(await b.read('#noteHint'), /Required/);
    const note = 'Wrong page, "quoted"\nsecond line';
    await b.set('#notes', note);
    assert.match(await b.read('#open'), /complete/);
    await b.screenshot('review-desktop');

    await b.click('#next');
    assert.equal(await title(), corpus.entries[1].content.title);
    assert.equal(await b.active(), 'title');
    assert.equal(await b.count('#scores input:checked'), 0);
    assert.equal(await b.evaluate('return document.querySelector("#notes").value'), '');

    // A saved file restores the work. A file for other ideas changes nothing.
    const progress = await b.download('#save', 'liftharrier-review-core-progress.csv');
    const saved = join(temp, 'saved.csv'), wrong = join(temp, 'wrong.csv');
    await writeFile(saved, progress);
    await writeFile(wrong, progress.replace('may improve', 'will improve'));
    await b.click('#' + keys[0] + '1');
    const settled = async pattern => { for (let i = 0; i < 50 && !pattern.test(await status()); i++) await new Promise(r => setTimeout(r, 50)); assert.match(await status(), pattern); };
    await b.upload('#load', wrong); await settled(/nothing was changed/);
    assert.equal(await b.evaluate('return document.getElementById(arguments[0]).checked', keys[0] + '1'), true);
    await b.upload('#load', saved); await settled(/opened/);
    assert.equal(await b.count('#scores input:checked'), 0);
    await b.click('#previous');
    assert.equal(await b.evaluate('return document.querySelector("#notes").value'), note);

    await b.viewport(390, 844, true); await b.layout(390); await b.accessible('review, mobile'); await b.screenshot('review-mobile');
    await b.viewport(320, 844, true); await b.layout(320); await b.accessible('review, 320 px');
    await b.viewport(1280, 900);

    for (let i = 1; i < total; i++) { await b.click('#nextOpen'); for (const key of keys) await b.click('#' + key + '2'); }
    assert.equal(await b.read('#progressText'), total + ' of ' + total + ' ideas complete');
    assert.equal(await b.disabled('#nextOpen'), true);
    await b.accessible('review complete, desktop');
    const result = readWorksheet(await b.download('#finish', 'liftharrier-review-core-complete.csv'), corpus);
    assert.equal(result.size, total);
    assert.deepEqual(result.get(corpus.entries[0].rowId), { scores: Object.fromEntries(keys.map((k, i) => [k, i ? 2 : 0])), notes: note });
    console.log('Review page: keyboard scoring, note rule, save, restore, wrong file, mobile and import.');
  }, build);
} finally { await rm(temp, { recursive: true, force: true }); }
