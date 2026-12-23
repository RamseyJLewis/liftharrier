import test from 'node:test';
import assert from 'node:assert/strict';
import { CONTEXTS, FRICTIONS, GOALS, approveBrief, countRuledOut, elementsFor, generateIdeas, localDraft, previewBrief, templateProposals, validateBrief, validateLocalDraft } from '../demo/core.mjs';
import { ELEMENTS, TEMPLATES } from '../demo/templates.mjs';
import { reviewPacket } from '../demo/review-packet.mjs';
import { buildRequest } from '../server/ai/prompt.ts';

const all = new Map(Object.values(TEMPLATES).flat().map(t => [t.id, t]));
const briefs = CONTEXTS.flatMap(context => GOALS.flatMap(goal => FRICTIONS.map(friction => ({ context, goal, friction, evidence: 'none' }))));
const withState = (brief, change = {}, base = 'unknown') => ({ ...brief, elements: { ...Object.fromEntries(elementsFor(brief).map(k => [k, base])), ...change } });
const draft = brief => localDraft(approveBrief(previewBrief(brief), true));
const lead = { context: 'content', goal: 'lead', friction: 'effort', evidence: 'none' };

test('every named element is used, and unstated elements mean unknown', () => {
  const used = new Set([...all.values()].flatMap(t => t.needs));
  assert.deepEqual([...used].sort(), Object.keys(ELEMENTS).sort());
  for (const brief of briefs) {
    assert.deepEqual(validateBrief(brief), validateBrief(withState(brief)));
    assert.deepEqual(generateIdeas(brief), generateIdeas(withState(brief)));
    assert.equal(countRuledOut(brief), 0);
  }
});

test('an absent element removes every idea that needs it, for every brief and element', () => {
  for (const brief of briefs) for (const key of elementsFor(brief)) {
    const stated = withState(brief, { [key]: 'absent' });
    assert.ok(countRuledOut(stated) > 0);
    let ideas = [];
    try { ideas = generateIdeas(stated); } catch (error) { assert.equal(error.message, 'NO_APPLICABLE_TEMPLATE'); }
    assert.ok(ideas.every(i => !all.get(i.attribution.templateId).needs.includes(key)));
  }
});

test('fewer than three ideas are given instead of padding, and none is an explicit error', () => {
  const one = draft(withState(lead, { form: 'absent' }));
  assert.equal(one.ideas.length, 1);
  assert.deepEqual(validateLocalDraft(JSON.parse(JSON.stringify(one))), one);
  assert.equal((reviewPacket(one).match(/Decision: pending/g) ?? []).length, 1);
  assert.match(reviewPacket(one), /A lead form: stated as missing/);
  const none = withState({ context: 'content', goal: 'engagement', friction: 'trust', evidence: 'none' }, {}, 'absent');
  assert.throws(() => draft(none), /NO_APPLICABLE_TEMPLATE/);
  assert.throws(() => templateProposals(none), /NO_APPLICABLE_TEMPLATE/);
});

test('a confirmed element favors its ideas but is never called observed', () => {
  const brief = { context: 'content', goal: 'engagement', friction: 'clarity', evidence: 'none' };
  const ideas = generateIdeas(withState(brief, { sections: 'present' }));
  const idea = ideas.find(i => i.attribution.templateId === 'clarity/section-links');
  assert.deepEqual(idea.attribution.elements, [{ name: ELEMENTS.sections, status: 'stated-by-author', inspected: false }]);
  assert.ok(idea.attribution.notObserved.includes('page element'));
  for (const b of briefs) for (const i of generateIdeas(withState(b, {}, 'present'))) assert.ok(i.attribution.elements.every(e => e.inspected === false));
  // Confirmation changes which ideas are picked when more than three are eligible.
  const shop = { context: 'ecommerce', goal: 'conversion', friction: 'clarity', evidence: 'none' };
  const picked = b => generateIdeas(b).map(i => i.attribution.templateId);
  assert.ok(!picked(shop).includes('clarity/visual-hierarchy'));
  assert.ok(picked(withState(shop, { cta: 'present' })).includes('clarity/visual-hierarchy'));
});

test('elements accept only the relevant keys and fixed states', () => {
  for (const elements of [{}, null, [], 'cta', { form: 'maybe' }, { form: true }, { form: 'present', cta: 'present' }, { cta: 'present' }]) {
    assert.throws(() => validateBrief({ ...lead, elements }), /INVALID/);
  }
  let read = false;
  const trap = {};
  Object.defineProperty(trap, 'form', { enumerable: true, get() { read = true; return 'present'; } });
  assert.throws(() => validateBrief({ ...lead, elements: trap }));
  assert.equal(read, false);
});

test('the prompt states page elements in fixed words only', () => {
  const base = buildRequest(lead, 100).user;
  assert.equal(buildRequest(withState(lead), 100).user, base);
  assert.equal(buildRequest(withState(lead, { form: 'present' }), 100).user, base + '\nThe author says these exist: ' + ELEMENTS.form + '.');
  assert.match(buildRequest(withState(lead, { form: 'absent' }), 100).user, /missing, so do not propose changes to them: A lead form\.$/);
});
