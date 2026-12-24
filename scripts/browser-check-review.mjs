// Completes the generated review page in a real browser, then feeds the result to the importer.
// The scores are synthetic and are not human judgments.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBrowserChecks } from './browser-harness.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { buildCorpus } from '../evaluation/corpus.mjs';
import { orderFor } from '../evaluation/order.mjs';
import { reviewPage } from '../evaluation/review-page.mjs';
import { readWorksheet } from '../evaluation/worksheet.mjs';

const corpus = buildCorpus('core'), ideas = orderFor(corpus.entries, 'R1'), total = ideas.length, keys = RUBRIC.map(r => r.key);
const temp = await mkdtemp(join(tmpdir(), 'lift-review-'));
const build = async folder => { await mkdir(folder); await writeFile(join(folder, 'index.html'), await reviewPage(corpus)); };
try {
  await runBrowserChecks(async b => {
    const status = () => b.read('#status'), title = () => b.read('#title');
    assert.equal(await b.read('#progressText'), '0 of ' + total + ' ideas complete');
    assert.equal(await title(), ideas[0].content.title);
    assert.equal(await b.disabled('#previous'), true);
    assert.equal(await b.disabled('#finish'), true);
    await b.accessible('review start, desktop');

    // Score the first idea with real keys, then check the note rule.
    await b.focus('#' + keys[0] + '0'); await b.keyboard(' ');
    assert.equal(await b.evaluate('return document.getElementById(arguments[0]).checked', keys[0] + '0'), true);
    for (const key of keys.slice(1)) await b.click('#' + key + '2');
    assert.match(await b.read('#open'), /Still needed for this idea: Note\./);
    assert.match(await b.read('#noteHint'), /Required/);
    const note = '=1+1, "quoted"\nsecond line '; // Starts like a formula and ends with a space.
    await b.set('#notes', note);
    assert.match(await b.read('#open'), /complete/);
    await b.screenshot('review-desktop');

    await b.click('#next');
    assert.equal(await title(), ideas[1].content.title);
    assert.equal(await b.active(), 'title');
    assert.equal(await b.count('#scores input:checked'), 0);
    assert.equal(await b.evaluate('return document.querySelector("#notes").value'), '');

    // A saved file restores the work. A file for other ideas changes nothing.
    const progress = await b.download('#save', 'liftharrier-review-core-R1-progress.csv');
    assert.ok(progress.includes('"\'=1+1, ""quoted""'), 'The note is not protected in the file');
    const saved = join(temp, 'saved.csv'), wrong = join(temp, 'wrong.csv');
    await writeFile(saved, progress);
    await writeFile(wrong, progress.replace('may improve', 'will improve'));
    await b.click('#' + keys[0] + '1');
    const settled = async pattern => { for (let i = 0; i < 50 && !pattern.test(await status()); i++) await new Promise(r => setTimeout(r, 50)); assert.match(await status(), pattern); };
    await b.upload('#load', wrong); await settled(/nothing was changed/);
    assert.equal(await b.evaluate('return document.getElementById(arguments[0]).checked', keys[0] + '1'), true);
    
    // Answers that differ from the file are replaced only after a yes.
    const checked = id => b.evaluate('return document.getElementById(arguments[0]).checked', id);
    const until = async (test, what) => { for (let i = 0; i < 50 && !await test(); i++) await new Promise(r => setTimeout(r, 50)); assert.ok(await test(), what); };
    const asked = () => until(async () => !await b.hidden('#confirm'), 'No confirmation appeared');
    await b.upload('#load', saved); await asked();
    assert.match(await b.read('#confirmText'), /different answers for 1 idea you/);
    assert.equal(await b.active(), 'keep');
    await b.accessible('replace question, desktop'); await b.screenshot('review-replace');
    await b.click('#keep');
    assert.equal(await b.hidden('#confirm'), true);
    assert.equal(await checked(keys[0] + '1'), true);
    await b.upload('#load', saved); await asked();
    await b.click('#' + keys[1] + '1'); // An edit answers the question: keep.
    assert.equal(await b.hidden('#confirm'), true);
    await settled(/You changed an answer/);
    assert.equal(await checked(keys[1] + '1'), true);

    // Hold each file read open, so that edits and newer files can arrive in between.
    await b.evaluate('window.reads=[];window.realText=File.prototype.text;File.prototype.text=function(){return new Promise((ok,no)=>reads.push({ok:async()=>ok(await realText.call(this)),no}))}');
    const finish = (index, how = 'ok') => b.evaluate('return Promise.resolve(reads[arguments[0]][arguments[1]](new Error("read failed"))).then(()=>new Promise(r=>setTimeout(r,50)))', index, how);
    const held = async (path, count) => { await b.upload('#load', path); await until(async () => await b.evaluate('return reads.length') === count, 'File read did not start'); };
    await held(saved, 1);
    await b.click('#' + keys[2] + '1'); await finish(0);
    assert.equal(await checked(keys[2] + '1'), true);
    assert.equal(await b.hidden('#confirm'), true);
    assert.match(await status(), /You changed an answer/);
    // The newer, wrong file wins. The older, valid one arrives last and does nothing.
    await held(saved, 2); await held(wrong, 3);
    await finish(2); assert.match(await status(), /nothing was changed/);
    await finish(1); assert.match(await status(), /nothing was changed/);
    assert.equal(await b.hidden('#confirm'), true);
    // An older failure must not cancel the newer, valid file.
    await held(wrong, 4); await held(saved, 5);
    await finish(3, 'no'); assert.match(await status(), /Opening/);
    await finish(4); await asked(); await b.click('#keep');
    await held(saved, 6); await finish(5, 'no'); assert.match(await status(), /could not be read/);
    assert.equal(await checked(keys[2] + '1'), true);
    await b.evaluate('File.prototype.text=window.realText');

    await b.upload('#load', saved); await asked(); await b.click('#replace'); await settled(/opened/);
    assert.equal(await b.active(), 'title');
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
    const result = readWorksheet(await b.download('#finish', 'liftharrier-review-core-R1-complete.csv'), corpus);
    assert.equal(result.size, total);
    assert.deepEqual(result.get(ideas[0].rowId), { scores: Object.fromEntries(keys.map((k, i) => [k, i ? 2 : 0])), notes: note.trim() });
    console.log('Review page: keyboard scoring, note rule, save, restore, wrong, late and competing files, replace question, formula-safe notes, mobile and import.');
  }, build);
} finally { await rm(temp, { recursive: true, force: true }); }
