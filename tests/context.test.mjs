import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTEXTS, EVIDENCE_LEVELS, FRICTIONS, GOALS, approveBrief, assembleProposals, countRuledOut, detailsFor, elementsFor, generateIdeas, localDraft, previewBrief, templateProposals, validateBrief, validateLocalDraft } from '../demo/core.mjs';
import { DETAILS, fitScore, tailor, withinScope, workFor } from '../demo/context.mjs';
import { TEMPLATES } from '../demo/templates.mjs';
import { textProblems } from '../demo/text-policy.mjs';
import { reviewPacket } from '../demo/review-packet.mjs';
import { buildRequest } from '../server/ai/prompt.ts';

const all = Object.values(TEMPLATES).flat();
const briefs = CONTEXTS.flatMap(context => GOALS.flatMap(goal => FRICTIONS.map(friction => ({ context, goal, friction, evidence: 'none' }))));
const none = Object.fromEntries(DETAILS.map(k => [k, 'unknown']));
const say = (brief, details) => ({ ...brief, details: { ...none, ...details } });
const draft = brief => localDraft(approveBrief(previewBrief(brief), true));
const ids = brief => generateIdeas(brief).map(i => i.attribution.templateId);
const saas = { context: 'saas', goal: 'lead', friction: 'clarity', evidence: 'none' };

// The wording and choice of ideas in frozen scoring set 2 are guarded by the digest test in evaluation.test.mjs.
test('a brief without context answers says so and gets no example, fit or context note', () => {
  for (const brief of briefs) {
    assert.deepEqual(draft(brief), draft(say(brief, {})));
    const d = draft(brief);
    assert.deepEqual([d.context.stated, d.context.confirmProblem, d.context.planNotes, d.context.alsoWatch], [[], [], [], null]);
    assert.equal(d.context.unanswered.length, DETAILS.length);
    for (const i of d.ideas) { assert.equal(i.tailoring.example, null); assert.deepEqual(i.tailoring.matchedAnswers, []); assert.match(i.priority.basis, /estimated effort only/); }
  }
});

test('every place where a problem shows brings a fitting idea first, for every brief', () => {
  for (const brief of briefs) {
    const { symptom } = detailsFor(brief);
    assert.ok(symptom.length > 0);
    for (const { value, label } of symptom) {
      const ideas = generateIdeas(say(brief, { symptom: value }));
      assert.deepEqual(ideas[0].tailoring.matchedAnswers, [label]);
      assert.match(ideas[0].priority.basis, /fit with your answers.*impact is unknown/);
    }
  }
  // The answer changes which ideas are picked, not just their labels.
  const picks = detailsFor(saas).symptom.map(s => ids(say(saas, { symptom: s.value })).join());
  assert.equal(new Set(picks).size, picks.length);
});

test('a team that can change only wording gets no layout or code idea', () => {
  for (const brief of briefs) for (const [scope, allowed] of [['wording', ['wording']], ['layout', ['wording', 'layout']], ['code', ['wording', 'layout', 'code']]]) {
    let ideas = [];
    try { ideas = generateIdeas(say(brief, { scope })); } catch (error) { assert.equal(error.message, 'NO_APPLICABLE_TEMPLATE'); }
    assert.ok(ideas.every(i => allowed.includes(i.tailoring.work)));
    assert.equal(countRuledOut(say(brief, { scope })), all.filter(t => t.id.startsWith(brief.friction + '/') && t.contexts.includes(brief.context) && t.goals.includes(brief.goal) && !withinScope({ ...none, scope }, t.id)).length);
  }
  assert.throws(() => draft(say({ ...saas, goal: 'conversion', friction: 'effort' }, { scope: 'wording' })), /NO_APPLICABLE_TEMPLATE/);
});

test('context never overrides a missing element', () => {
  for (const brief of briefs) for (const key of elementsFor(brief)) for (const { value } of detailsFor(brief).symptom) {
    const stated = { ...say(brief, { symptom: value, device: 'phone', arrival: 'ad' }), elements: Object.fromEntries(elementsFor(brief).map(k => [k, k === key ? 'absent' : 'unknown'])) };
    let picked = [];
    try { picked = ids(stated); } catch (error) { assert.equal(error.message, 'NO_APPLICABLE_TEMPLATE'); }
    assert.ok(picked.every(id => !all.find(t => t.id === id).needs.includes(key)));
  }
});

test('each template has an invented example for each offer, page and goal it can appear with', () => {
  const seen = new Set();
  for (const t of all) for (const context of t.contexts) for (const goal of t.goals) for (const { value } of detailsFor({ context, goal, friction: t.id.split('/')[0], evidence: 'none' }).offer) {
    const { example } = tailor({ goal, details: { ...none, offer: value } }, t.id), at = [t.id, value, goal].join(' ');
    assert.equal(example.status, 'invented');
    assert.notEqual(example.control, example.variant, at);
    for (const text of [example.about, example.control, example.variant]) {
      assert.deepEqual(textProblems(text, 300), [], at + ': ' + text);
      assert.doesNotMatch(text, /undefined|null|\[object|  /, at);
    }
    seen.add(t.id);
  }
  assert.equal(seen.size, all.length);
});

test('context answers are fixed choices for this page and friction only', () => {
  for (const details of [{}, null, [], 'x', { ...none, extra: 'unknown' }, { ...none, offer: 'guide' }, { ...none, symptom: 'errors' }, { ...none, device: 'Client name' }, { ...none, scope: true }, { ...none, arrival: '__proto__' }, { ...none, offer: 'constructor' }]) {
    assert.throws(() => validateBrief({ ...saas, details }), /INVALID/, JSON.stringify(details));
  }
  let read = false;
  const trap = { ...none };
  Object.defineProperty(trap, 'offer', { enumerable: true, get() { read = true; return 'unknown'; } });
  assert.throws(() => validateBrief({ ...saas, details: trap }));
  assert.equal(read, false);
});

test('the problem check asks for the kind of evidence the author lacks', () => {
  const checks = evidence => draft({ ...say(saas, { symptom: 'no-action' }), evidence }).context.confirmProblem;
  assert.deepEqual(EVIDENCE_LEVELS.map(e => checks(e).length), [2, 1, 1, 2]);
  assert.match(checks('qualitative')[0], /^Count /);
  assert.match(checks('analytics')[0], /ask what they would do next/);
});

test('answers stay self-reported, and an edited context or example is refused', () => {
  const d = draft(say(saas, { offer: 'sales-led', symptom: 'no-action', device: 'phone', arrival: 'ad', scope: 'layout' }));
  assert.equal(d.context.status, 'self-reported-not-inspected');
  assert.deepEqual(d.context.unanswered, []);
  assert.deepEqual(validateLocalDraft(JSON.parse(JSON.stringify(d))), d);
  for (const f of [x => { x.context.stated[0].answer = 'A real client'; }, x => { x.context.status = 'verified'; }, x => { x.ideas[0].tailoring.example.variant = 'Text from elsewhere'; }, x => { x.ideas[0].tailoring.example.status = 'observed'; }]) {
    const changed = structuredClone(d); f(changed);
    assert.throws(() => reviewPacket(changed), /INVALID_REVIEW_DRAFT/);
  }
  const packet = reviewPacket(d);
  assert.equal(packet.match(/\*\*Invented example, payroll software:\*\*/g).length, 3);
  assert.equal(packet.match(/Not from any real page\./g).length, 3);
  assert.match(packet, /## Before you build/);
  assert.match(packet, /Device most people use: Mostly phones \(self-reported, not inspected\)/);
  assert.doesNotMatch(packet, /\bundefined\b/);
});

test('text from elsewhere is never said to fit the answers and gets no example', () => {
  const brief = say(saas, { offer: 'sales-led', symptom: 'no-action', arrival: 'ad' });
  for (const idea of assembleProposals(templateProposals(brief), brief)) { assert.equal(idea.tailoring, null); assert.match(idea.priority.basis, /estimated effort only/); }
});

test('the prompt states context in fixed words only', () => {
  const base = buildRequest(saas, 100).user;
  assert.equal(buildRequest(say(saas, {}), 100).user, base);
  assert.equal(buildRequest(say(saas, { device: 'phone', scope: 'wording' }), 100).user, base + '\nDevice most people use, according to the author: Mostly phones.\nPropose only changes of this kind: Wording only.');
});

test('every template has a kind of work, and every id in the context tables exists', () => {
  const source = readFileSync(new URL('../demo/context.mjs', import.meta.url), 'utf8');
  const known = new Set(all.map(t => t.id));
  assert.deepEqual([...source.matchAll(/'((?:clarity|trust|effort)\/[a-z-]+)'/g)].map(m => m[1]).filter(id => !known.has(id)), []);
  assert.deepEqual(new Set(all.map(t => workFor(t.id))), new Set(['wording', 'layout', 'code']));
  // Where the problem shows outweighs every other answer together.
  for (const t of all) assert.ok(fitScore({ ...none, device: 'phone', arrival: 'ad' }, t.id) < 4);
});
