import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CONTEXTS, EVIDENCE_LEVELS, FRICTIONS, GOALS, approveBrief, assembleProposals, countRuledOut, detailsFor, elementsFor, generateIdeas, localDraft, previewBrief, templateProposals, validateBrief, validateLocalDraft } from '../demo/core.mjs';
import { CONTEXT_CASES, caseDraft, contextReview } from '../evaluation/context-cases.mjs';
import { DETAILS, alsoWatchFor, fitScore, tailor, withinScope, workFor } from '../demo/context.mjs';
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

test('no idea goes beyond what the team can change', () => {
  for (const brief of briefs) for (const [scope, allowed] of [['wording', ['wording']], ['text', ['wording', 'text']], ['layout', ['wording', 'text', 'layout']], ['code', ['wording', 'text', 'layout', 'code']]]) {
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
  assert.equal(buildRequest(say(saas, { device: 'phone', scope: 'wording' }), 100).user, base + '\nDevice most people use, according to the author: Mostly phones.\nPropose only changes of this kind: Change existing text only.');
});

test('every template has a kind of work, and every id in the context tables exists', () => {
  const source = readFileSync(new URL('../demo/context.mjs', import.meta.url), 'utf8');
  const known = new Set(all.map(t => t.id));
  assert.deepEqual([...source.matchAll(/'((?:clarity|trust|effort)\/[a-z-]+)'/g)].map(m => m[1]).filter(id => !known.has(id)), []);
  assert.deepEqual(new Set(all.map(t => workFor(t.id))), new Set(['wording', 'text', 'layout', 'code']));
  // Where the problem shows outweighs every other answer together.
  for (const t of all) assert.ok(fitScore({ ...none, device: 'phone', arrival: 'ad' }, t.id) < 4);
});

// Expected levels are written out here, from what each change does to a page, and not read from the product table.
test('every template needs the level of change that its text describes', () => {
  const expected = {
    wording: ['clarity/cta-copy', 'clarity/tour-label'],
    text: ['clarity/page-summary', 'clarity/form-purpose', 'trust/reassurance', 'trust/next-steps', 'trust/returns-terms', 'trust/billing-terms', 'trust/data-use', 'trust/authorship', 'trust/specification-source'],
    layout: ['clarity/value-proposition', 'clarity/visual-hierarchy', 'clarity/product-options', 'clarity/comparison', 'clarity/section-links', 'clarity/next-topic', 'trust/verified-proof', 'trust/sources', 'trust/disclosure', 'trust/product-photos', 'trust/security-overview', 'trust/customer-example', 'effort/key-information', 'effort/readable-sections'],
    code: ['trust/review-topics', 'effort/remove-step', 'effort/reachable-action', 'effort/preserve-options', 'effort/fewer-fields', 'effort/form-guidance', 'effort/expandable-detail', 'effort/image-controls']
  };
  assert.deepEqual(Object.values(expected).flat().sort(), all.map(t => t.id).sort());
  for (const [work, list] of Object.entries(expected)) for (const id of list) assert.equal(workFor(id), work, id);
  for (const id of ['clarity/new-template', 'toString', '', undefined]) assert.throws(() => workFor(id), /UNKNOWN_TEMPLATE/);
  // The text itself: nothing that names a link, heading, move or behavior may count as a text change.
  for (const t of all.filter(t => ['wording', 'text'].includes(workFor(t.id)) && t.id !== 'clarity/tour-label')) assert.doesNotMatch(t.variant, /\b(links?|headings?|sections?|move|break|filter|remove|preserve|validation|controls|photo\w*|distinct)\b/i, t.id);
});

test('an example of a wording change edits one existing text in place', () => {
  for (const t of all.filter(t => workFor(t.id) === 'wording')) for (const context of t.contexts) for (const goal of t.goals) for (const { value } of detailsFor({ context, goal, friction: 'clarity', evidence: 'none' }).offer) {
    const { control, variant } = tailor({ goal, details: { ...none, offer: value } }, t.id).example;
    const place = /^The (?:button|link) says “/;
    assert.equal(place.exec(control)?.[0], place.exec(variant)[0]);
  }
});

test('the reviewed counterexample: a wording-only team is not told to restructure a page', () => {
  const brief = say({ context: 'saas', goal: 'engagement', friction: 'effort', evidence: 'none' }, { offer: 'self-serve', symptom: 'hunting', scope: 'wording' });
  assert.throws(() => generateIdeas(brief), /NO_APPLICABLE_TEMPLATE/);
  assert.equal(ids({ ...brief, details: { ...brief.details, scope: 'layout' } })[0], 'effort/readable-sections');
});

test('what else to watch is written for the goal and never borrowed from another goal', () => {
  const offers = CONTEXTS.flatMap(context => detailsFor({ context, goal: 'conversion', friction: 'clarity', evidence: 'none' }).offer.map(o => [context, o.value]));
  assert.equal(offers.length, 9);
  for (const [context, offer] of offers) {
    const watch = Object.fromEntries(GOALS.map(goal => [goal, alsoWatchFor(offer, goal)]));
    for (const goal of GOALS) for (const friction of FRICTIONS) assert.equal(draft(say({ context, goal, friction, evidence: 'none' }, { offer })).context.alsoWatch, watch[goal]);
    assert.ok(watch.conversion);
    assert.notEqual(watch.engagement, watch.conversion);
    if (watch.engagement) { assert.match(watch.engagement, /^(Visitors|Readers|Questions) /); assert.doesNotMatch(watch.engagement, /\b(trials?|orders?|returns|sign-ups?|demo requests)\b/i); }
  }
  assert.equal(alsoWatchFor('consumable', 'engagement'), null);
  assert.equal(alsoWatchFor('unknown', 'engagement'), null);
});

test('text from elsewhere is marked as unchecked against what the team can change', () => {
  const lead = say({ context: 'saas', goal: 'lead', friction: 'effort', evidence: 'none' }, { scope: 'code' });
  const proposals = templateProposals(lead), limited = { ...lead, details: { ...lead.details, scope: 'wording' } };
  // Removing form fields is far more than a wording change. It is accepted as text, and says that nobody checked it.
  const ideas = assembleProposals(proposals, limited);
  assert.ok(ideas.some(i => /Remove form fields/.test(i.variant)));
  for (const i of ideas) { assert.equal(i.tailoring, null); assert.deepEqual(i.scopeCheck, { limit: 'Change existing text only', status: 'unverified-needs-human-review' }); }
  assert.ok(assembleProposals(proposals, say(lead, {})).every(i => i.scopeCheck.status === 'not-stated'));
  assert.ok(generateIdeas(lead).every(i => i.scopeCheck.status === 'within-limit'));
});

test('a problem that no usable idea acts on is said plainly', () => {
  const lead = { context: 'content', goal: 'lead', friction: 'trust', evidence: 'none' };
  const d = draft({ ...say(lead, { symptom: 'worried-data' }), elements: { cta: 'unknown', form: 'absent', proof: 'unknown', terms: 'absent' } });
  assert.equal(d.context.problemFit.status, 'no-match');
  assert.ok(d.ideas.length > 0 && d.ideas.every(i => i.tailoring.role === 'alternative-starting-point'));
  const packet = reviewPacket(d);
  assert.match(packet, /No template that you can use acts on “People worry about privacy or security”/);
  assert.equal(packet.match(/\*\*Role:\*\* alternative starting point/g).length, d.ideas.length);
  assert.equal(draft(say(lead, { symptom: 'worried-data' })).context.problemFit.status, 'matched');
  assert.equal(draft(lead).context.problemFit, null);
  // For every brief: the status always agrees with the ideas.
  for (const brief of briefs) for (const { value } of detailsFor(brief).symptom) for (const scope of ['wording', 'text', 'layout', 'code']) {
    let made; try { made = draft(say(brief, { symptom: value, scope, device: 'phone', arrival: 'ad' })); } catch { continue; }
    const fits = made.ideas.map(i => i.tailoring.role === 'fits-problem');
    assert.equal(made.context.problemFit.status, fits.some(Boolean) ? 'matched' : 'no-match');
    // A fitting idea always comes before an alternative.
    assert.deepEqual(fits, [...fits].sort((a, b) => b - a));
  }
});

test('policy examples show the same required information in both versions and name an owner check', () => {
  const example = (id, offer, goal) => tailor({ goal, details: { ...none, offer } }, id).example;
  for (const offer of ['clothing', 'electronics', 'consumable']) {
    const e = example('trust/returns-terms', offer, 'conversion');
    assert.match(e.variant, /delivery time and .*return/);
    assert.doesNotMatch(e.variant, /warranty|repeat order/);
    assert.match(e.control, /^The same terms are shown/);
  }
  for (const offer of ['self-serve', 'sales-led', 'developer']) assert.match(example('trust/billing-terms', offer, 'conversion').control, /^The same terms are shown/);
  for (const offer of ['guide', 'comparison', 'news']) assert.match(example('trust/disclosure', offer, 'engagement').control, /required note/);
  for (const [id, offer, goal] of [['trust/returns-terms', 'clothing', 'conversion'], ['trust/data-use', 'guide', 'lead'], ['trust/security-overview', 'developer', 'engagement'], ['trust/authorship', 'news', 'engagement'], ['trust/disclosure', 'news', 'engagement']]) assert.match(example(id, offer, goal).ownerCheck, /confirm the exact wording.*Never test leaving it out/);
  assert.equal(example('clarity/cta-copy', 'guide', 'lead').ownerCheck, null);
});

test('the context review covers each offer and problem, and stays apart from the scoring sets', () => {
  const seen = key => new Set(CONTEXT_CASES.map(x => x.details[key]));
  const choices = key => new Set(briefs.flatMap(b => detailsFor(b)[key].map(x => x.value)));
  for (const key of ['offer', 'symptom']) assert.deepEqual([...seen(key)].sort(), [...choices(key)].sort());
  assert.equal(new Set(CONTEXT_CASES.map(x => x.id)).size, CONTEXT_CASES.length);
  assert.ok(CONTEXT_CASES.some(x => caseDraft(x).context.problemFit.status === 'no-match'));
  const text = contextReview();
  assert.equal(text, contextReview());
  assert.match(text, /Status: UNREVIEWED.*separate from the frozen scoring sets/);
  assert.doesNotMatch(text, /undefined|\[object/);
  for (const t of all) assert.ok(text.includes('| ' + t.id + ' |'));
});
