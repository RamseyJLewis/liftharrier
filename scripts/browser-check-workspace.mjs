// The complete journey of the unreleased workspace, with made-up answers in a real browser.
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runBrowserChecks } from './browser-harness.mjs';
import { buildWorkspace } from './build-workspace.mjs';
const temp = await mkdtemp(join(tmpdir(), 'lift-workspace-'));
try {
  await runBrowserChecks(async b => {
    const shot = async (name, selector) => { await b.evaluate('document.querySelector(arguments[0]).scrollIntoView({block:"start"})', selector); await b.screenshot(name); };
    const type = (selector, value) => b.set(selector, value);
    const pasted = value => b.evaluate('const e=document.querySelector("#answer");e.value=arguments[0];e.dispatchEvent(new Event("input",{bubbles:true}));', value);
    assert.match(await b.read('.hx-preview'), /Unreleased version/);
    await b.accessible('start');
    await b.click('#brief button[type=submit]'); assert.match(await b.read('#status'), /Mark at least one problem/); assert.equal(await b.active(), 'problem-no-action');
    await b.set('#context', 'saas'); await b.set('#goal', 'lead');
    await b.set('#problem-no-action', 'analytics'); await b.set('#problem-worried-data', 'none'); await b.set('#problem-errors', 'qualitative');
    assert.equal(await b.hidden('#elements'), false); await b.set('#element-form', 'present'); await b.set('#situation-offer', 'sales-led'); await b.set('#situation-device', 'phone');
    await type('#fact-action', 'write to me@site.invalid'); await b.click('#brief button[type=submit]'); assert.match(await b.read('#status'), /email address/); assert.equal(await b.count('#ideas article'), 0);
    await type('#fact-action', 'Submit'); await b.click('#brief button[type=submit]');
    const n = await b.count('#ideas article'); assert.ok(n >= 5, String(n)); assert.equal(await b.active(), 'ideasTitle'); assert.match(await b.read('#ideas article'), /You have evidence/);
    // Words copied from a made-up page, a contradiction, and what the person saw there.
    await b.evaluate('document.querySelector("#moreFactFields").closest("details").open=true'); await b.set('#fact-form', 'Name, work email, phone, company size'); assert.equal(await b.count('#ideas article'), 0);
    await b.set('#element-form', 'absent'); await b.evaluate('document.querySelector("#moreFactFields").closest("details").open=false'); await b.click('#brief button[type=submit]'); assert.match(await b.read('#status'), /this part is missing/); assert.equal(await b.active(), 'element-form');
    await b.set('#element-form', 'present'); await b.click('#brief button[type=submit]'); assert.match(await b.read('#ideas'), /Name, work email, phone, company size/); assert.match(await b.read('#ideas'), /“Submit” is a general label/);
    const last = await b.evaluate('return [...document.querySelectorAll("#ideas article select")].at(-1).id'), title = await b.evaluate('return document.querySelector("#ideas article:last-child h3").textContent.replace(/^\\d+\\. /,"")');
    await b.set('#' + last, 'no'); assert.equal(await b.count('#ideas article'), n - 1); assert.equal(await b.hidden('#setAside'), false); assert.ok((await b.read('#setAsideList')).includes(title)); assert.equal(await b.active(), last); assert.match(await b.read('#status'), /was set aside/); await b.accessible('an idea set aside');
    await b.set('#' + last, 'yes'); assert.equal(await b.hidden('#setAside'), true); assert.equal(await b.count('#ideas article'), n); assert.equal(await b.active(), last); await b.set('#' + last, '');
    await b.set('#seen-clarity-cta-copy', 'yes'); assert.match(await b.read('#ideas article'), /You say this is true on your page/);
    // Another button text, a cleared text, a changed element, goal or problem must not carry the old answer along.
    const cta = '#seen-clarity-cta-copy', answered = () => b.evaluate('return document.querySelector(arguments[0])?.value ?? null', cta), show = () => b.click('#brief button[type=submit]');
    const fresh = async why => { await show(); assert.equal(await answered(), '', why); assert.doesNotMatch(await b.read('#ideas'), /You say this is true/, why); await b.click('#writePrompt'); assert.doesNotMatch(await b.read('#prompt'), /True on this page/, why); await b.set(cta, 'yes'); assert.match(await b.read('#ideas article'), /You say this is true/, why); };
    await b.click('#ideas article .card-actions button'); await b.set('#fact-action', 'Download the pricing guide'); assert.match(await b.read('#status'), /asked again what is true/); await fresh('new button text');
    await b.click('[data-view=backlog]'); assert.match(await b.read('#items'), /A second person confirmed this/); await b.evaluate('const x=()=>document.querySelector("#items .card-actions button:last-child").click();x();x()'); await b.click('[data-view=ideas]'); await show();
    await b.set('#fact-action', ''); await b.set('#fact-action', 'Submit'); await fresh('cleared and typed again');
    await b.set('#element-form', 'unknown'); await b.set('#element-form', 'present'); await fresh('changed element');
    await b.set('#goal', 'conversion'); await b.set('#goal', 'lead'); await b.set('#problem-errors', 'qualitative'); await b.set('#problem-worried-data', 'none'); await b.set('#element-form', 'present'); await b.set('#fact-form', 'Name, work email, phone, company size'); await fresh('changed goal');
    await b.set('#problem-no-action', ''); await b.set('#problem-no-action', 'analytics'); await fresh('changed problem');
    await b.set(cta, 'no'); await b.set('#fact-action', 'Start'); await show(); assert.equal(await b.hidden('#setAside'), true); await b.set('#fact-action', 'Submit'); await show(); await b.set(cta, 'yes');
    await b.set('#situation-device', 'both'); await b.set('#situation-device', 'phone'); await show(); assert.equal(await answered(), 'yes', 'a device answer says nothing about the page text');
    await b.accessible('ideas, desktop'); await shot('workspace-words', '#factFields'); await shot('workspace-ideas', '.hx-masthead'); await shot('workspace-card', '#ideas');
    await b.evaluate('[...document.querySelectorAll("#ideas article .card-actions button")].slice(0,2).forEach(x=>x.click())'); assert.equal(await b.read('#backlogCount'), '2');

    await b.click('[data-view=chat]'); await b.click('#writePrompt'); const prompt = await b.read('#prompt'); assert.match(prompt, /"Submit"/); assert.equal(await b.disabled('#copyPrompt'), true);
    await b.focus('#promptChecked'); await b.keyboard(' '); assert.equal(await b.disabled('#copyPrompt'), false); assert.equal(await b.download('#savePrompt', 'liftharrier-prompt.txt'), prompt);
    const request = /"request": "(LH-[0-9a-f]{8})"/.exec(prompt)[1];
    const good = { problem: 'errors', title: 'Show how to write a phone number', variant: 'Show an accepted example beside the phone field', rationale: 'a visible example may prevent a first mistake', reasonSignal: 'Participants who enter an invalid phone number at their first try, judged by one rule in both versions', reasonDirection: 'fall', requires: 'A phone field with a strict format', guardrail: 'Requests with an unusable phone number', effort: 'low' };
    await pasted('<img src=x onerror=alert(1)>'); await b.click('#readAnswer'); assert.match(await b.read('#chatStatus'), /not complete JSON/);
    await pasted('Here you go:\n```json\n' + JSON.stringify({ format: 'harrier-lift-answer/1', request, proposals: [good, { ...good, title: 'Boost sales', rationale: 'this will increase sales by 20%' }] }) + '\n```'); await b.set('#assistant', 'claude');
    await b.click('#readAnswer'); assert.equal(await b.count('#imported article'), 1); assert.match(await b.read('#rejected'), /Idea 2/); assert.equal(await b.active(), 'reviewTitle'); assert.doesNotMatch(await b.read('#rejected'), /20%/);
    await b.accessible('imported ideas'); await shot('workspace-chat', '#chatTitle'); await shot('workspace-imported', '#answerBody');
    await b.click('#imported .card-actions button'); assert.equal(await b.read('#backlogCount'), '2'); assert.match(await b.read('#imported [role=status]'), /Confirm first/);
    await b.click('#checked-0'); await b.click('#imported .card-actions button'); assert.equal(await b.read('#backlogCount'), '3');

    await b.click('[data-view=backlog]'); assert.equal(await b.count('#items article'), 3); assert.equal(await b.hidden('#work'), true);
    await b.set('#variant-LIFT-1', 'The button says Get my demo'); await b.set('#status-LIFT-1', 'next'); await b.set('#status-LIFT-2', 'dropped');
    await b.set('#notes-LIFT-3', 'call 0123 456 7890'); await b.click('#saveBacklog'); assert.match(await b.read('#backlogStatus'), /Fix the marked text/); await b.click('[data-view=ideas]'); assert.equal(await b.hidden('#backlogView'), false); await b.click('#up-LIFT-3'); assert.equal(await b.evaluate('return document.querySelector("#notes-LIFT-3").value'), 'call 0123 456 7890'); await b.set('#notes-LIFT-3', 'Ask the forms team');
    await b.click('#up-LIFT-3'); assert.equal(await b.active(), 'up-LIFT-3'); assert.match(await b.read('#items>li:nth-child(2)'), /LIFT-3/);
    await b.accessible('backlog, desktop'); await shot('workspace-backlog', '.hx-masthead');
    const md = await b.download('#exportMarkdown', 'liftharrier-tickets.md'); assert.match(md, /Get my demo/); assert.match(md, /as stated by the author/); assert.doesNotMatch(md, /LIFT-2/);
    assert.equal(JSON.parse(await b.download('#exportJson', 'liftharrier-tickets.json')).tickets.length, 2);
    const saved = await b.download('#saveBacklog', 'liftharrier-backlog.json'); assert.equal(JSON.parse(saved).items.length, 3);
    await b.click('#items>li:nth-child(2) .card-actions button:last-child'); assert.equal(await b.count('#items article'), 3);
    await b.click('#items>li:nth-child(2) .card-actions button:last-child'); assert.equal(await b.count('#items article'), 2);
    for (const width of [390, 320]) { await b.viewport(width, 844, true); await b.layout(width); await b.accessible('backlog, ' + width); if (width === 390) await shot('workspace-backlog-mobile', '#items'); }
    await b.click('[data-view=ideas]'); await b.layout(320); await b.accessible('ideas, 320'); await b.click('[data-view=chat]'); await b.layout(320); await b.viewport(1280, 900);

    // An edit makes the ideas, the prompt and the imported answer out of date.
    await b.set('#situation-device', 'both'); assert.equal(await b.count('#ideas article'), 0); assert.equal(await b.count('#imported article'), 0); assert.equal(await b.disabled('#copyPrompt'), true);
    await b.click('#readAnswer'); assert.match(await b.read('#chatStatus'), /belongs to other answers/);

    // The saved file opens in a fresh page, and a changed one is refused.
    await b.evaluate('window.onbeforeunload=null;window.addEventListener("beforeunload",e=>e.stopImmediatePropagation(),true);'); await b.goto();
    const file = join(temp, 'saved.json'), changed = join(temp, 'changed.json'); await writeFile(file, saved); await writeFile(changed, saved.replace('may prevent a first mistake', 'will double sales'));
    await b.click('[data-view=backlog]'); await b.upload('#openBacklog', changed);
    const until = async (selector, pattern) => { for (let i = 0; i < 60; i++) { if (pattern.test(await b.read(selector))) return; await new Promise(r => setTimeout(r, 50)); } assert.match(await b.read(selector), pattern); };
    await until('#backlogStatus', /was not opened/); assert.equal(await b.count('#items article'), 0);
    await b.upload('#openBacklog', file); await until('#backlogStatus', /3 ideas opened/); assert.equal(await b.evaluate('return document.querySelector("#variant-LIFT-1").value'), 'The button says Get my demo');
    assert.deepEqual(await b.evaluate('return [localStorage.length,sessionStorage.length,document.cookie]'), [0, 0, '']);
  }, buildWorkspace);
} finally { await rm(temp, { recursive: true, force: true }); }
