// One page, several problems. Each problem has its own evidence, and every idea comes from the existing
// templates through the same brief that the public page uses. The order follows fixed rules that are shown.
// It is not a score, and it predicts nothing.
import { CONTEXTS, EVIDENCE_LEVELS, FRICTIONS, GOALS, describeDetail, describeElement, describeEvidence, describeWork, detailsFor, elementsFor, generateIdeas, validateBrief } from './core.mjs';
import { TEMPLATES, effortRank, eligibleIds } from './templates.mjs';
import { ownTextProblem, record } from './plain-data.mjs';

export const CONTEXT_SCHEMA = 'harrier-lift-context/2';
export const SITUATION = Object.freeze(['offer', 'device', 'arrival', 'scope']);
// Words that the person copied from the page, and one line about its audience. LiftHarrier never checks them.
// fits names the ideas that change or depend on these words. shows names the page element they prove for the person.
const fact = (label, max, fits, shows = null) => Object.freeze({ label, max, fits: Object.freeze(fits), shows });
export const PAGE_FACTS = Object.freeze({
  headline: fact('Main headline', 120, ['clarity/value-proposition', 'clarity/page-summary', 'trust/authorship', 'trust/disclosure']),
  action: fact('Text on the main button', 60, ['clarity/cta-copy', 'clarity/visual-hierarchy', 'trust/reassurance', 'trust/next-steps', 'effort/reachable-action'], 'cta'),
  audience: fact('Who the page is for', 120, []),
  intro: fact('Text under the headline', 240, ['clarity/value-proposition', 'clarity/page-summary', 'effort/key-information']),
  nearAction: fact('Text next to the main button', 200, ['clarity/cta-copy', 'trust/reassurance', 'trust/next-steps', 'effort/key-information']),
  otherActions: fact('Other buttons and links near it', 200, ['clarity/visual-hierarchy']),
  options: fact('Choices people must make', 200, ['clarity/product-options', 'effort/preserve-options'], 'options'),
  form: fact('Form fields, in order', 240, ['clarity/form-purpose', 'trust/data-use', 'effort/fewer-fields', 'effort/form-guidance'], 'form'),
  terms: fact('Delivery, billing or privacy wording', 240, ['trust/returns-terms', 'trust/billing-terms', 'trust/data-use'], 'terms'),
  proof: fact('Reviews, badges or customer examples', 240, ['trust/verified-proof', 'trust/review-topics', 'trust/customer-example'], 'proof'),
  sections: fact('Section headings, in order', 240, ['clarity/section-links', 'effort/readable-sections', 'effort/expandable-detail'], 'sections'),
  related: fact('Text of links to related pages', 200, ['clarity/next-topic'], 'related')
});
export const SEEN = Object.freeze(['yes', 'no']);
const template = Object.freeze(Object.fromEntries(Object.values(TEMPLATES).flat().map(t => [t.id, t])));
const bad = 'INVALID_CONTEXT';
const base = ({ context, goal }, friction) => ({ context, goal, friction, evidence: 'none' });

// Every problem that at least one template for this page and goal can act on.
export function problemsFor(page) {
  return FRICTIONS.flatMap(friction => detailsFor(base(page, friction)).symptom.map(({ value, label }) => ({ value, label, friction })));
}
export const situationFor = page => { const all = detailsFor(base(page, FRICTIONS[0])); return SITUATION.map(key => ({ key, question: describeDetail(key), choices: all[key] })); };
export const elementsAsked = (page, problems) => [...new Set(problemsFor(page).filter(p => Object.hasOwn(problems, p.value)).flatMap(p => elementsFor(base(page, p.friction))))];

// Only wording that some idea for this page and goal can use, plus the audience.
export function factsAsked(page) {
  const ids = new Set(FRICTIONS.flatMap(friction => eligibleIds(base(page, friction))));
  return Object.keys(PAGE_FACTS).filter(key => !PAGE_FACTS[key].fits.length || PAGE_FACTS[key].fits.some(id => ids.has(id)));
}
// What each idea assumes about the page, as statements that the person can call true or not true.
export const assumptionsFor = (page, problems) => [...new Set(problemsFor(page).filter(p => Object.hasOwn(problems, p.value)).flatMap(p => eligibleIds(base(page, p.friction))))].map(id => ({ templateId: id, text: template[id].requires }));
// A yes or no holds only for the page facts it was given for. Any change to the page type, goal, copied words or
// elements drops every answer. A changed problem drops the answers that are no longer asked, so they can't return unseen.
export function keepSeen(seen, changed, page, problems) {
  if (!/^(?:problem|situation)-/.test(changed)) return {};
  const asked = assumptionsFor(page, problems).map(a => a.templateId);
  return Object.fromEntries(Object.entries(seen).filter(([id]) => asked.includes(id)));
}
const copied = (ctx, element) => Object.keys(ctx.page).some(key => ctx.page[key] && PAGE_FACTS[key].shows === element);

// Copied words prove that the element exists.
export const elementStates = ctx => Object.fromEntries(Object.entries(ctx.elements).map(([key, state]) => [key, copied(ctx, key) ? 'present' : state]));

export function briefFor(ctx, problem) {
  const { friction } = problemsFor(ctx).find(p => p.value === problem);
  const brief = { ...base(ctx, friction), evidence: ctx.problems[problem] };
  return validateBrief({ ...brief, elements: (states => Object.fromEntries(elementsFor(brief).map(k => [k, states[k]])))(elementStates(ctx)), details: { ...ctx.situation, symptom: problem } });
}

export function validateContext(value) {
  const c = record(value, ['schema', 'context', 'goal', 'problems', 'situation', 'elements', 'page', 'seen'], bad);
  if (c.schema !== CONTEXT_SCHEMA || !CONTEXTS.includes(c.context) || !GOALS.includes(c.goal)) throw Error(bad);
  const page = { context: c.context, goal: c.goal }, known = problemsFor(page).map(p => p.value);
  const marked = c.problems && typeof c.problems === 'object' ? Object.keys(c.problems) : [];
  if (marked.some(p => !known.includes(p))) throw Error(bad);
  const problems = record(c.problems, known.filter(p => marked.includes(p)), bad);
  if (Object.values(problems).some(level => !EVIDENCE_LEVELS.includes(level))) throw Error(bad);
  const elements = record(c.elements, elementsAsked(page, problems), bad), situation = record(c.situation, SITUATION, bad), facts = record(c.page, factsAsked(page), bad);
  for (const key of Object.keys(facts)) if (ownTextProblem(facts[key], PAGE_FACTS[key].max)) throw Error('INVALID_PAGE_TEXT');
  const statements = assumptionsFor(page, problems).map(a => a.templateId), answered = c.seen && typeof c.seen === 'object' ? Object.keys(c.seen) : [];
  if (answered.some(id => !statements.includes(id))) throw Error(bad);
  const seen = record(c.seen, statements.filter(id => answered.includes(id)), bad);
  if (Object.values(seen).some(x => !SEEN.includes(x))) throw Error(bad);
  const ctx = { schema: CONTEXT_SCHEMA, ...page, problems, situation, elements, page: facts, seen };
  if (Object.keys(elements).some(k => elements[k] === 'absent' && copied(ctx, k))) throw Error('PAGE_CONFLICT');
  if (!SITUATION.every(key => situation[key] === 'unknown' || situationFor(page).find(s => s.key === key).choices.some(x => x.value === situation[key]))) throw Error(bad);
  try { for (const problem of Object.keys(problems)) briefFor(ctx, problem); } catch { throw Error(bad); }
  return ctx;
}

// Labels that fit almost any button. A match is a reason to look, not proof of a problem, and it doesn't change the order.
const GENERAL_LABELS = Object.freeze(['submit', 'send', 'continue', 'next', 'go', 'ok', 'start', 'more', 'click here', 'learn more', 'read more', 'get started', 'find out more']);
const generalLabel = (ctx, templateId) => templateId === 'clarity/cta-copy' && GENERAL_LABELS.includes((ctx.page.action ?? '').toLowerCase());
export const factsFor = (ctx, templateId) => Object.keys(ctx.page).filter(key => ctx.page[key] && PAGE_FACTS[key].fits.includes(templateId)).map(key => ({ label: PAGE_FACTS[key].label, text: ctx.page[key] }));

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
// Reasons in the order in which they count.
function reasonsFor(o) {
  const { confirmed, needed } = o;
  return [
    o.held ? 'You have evidence that the problem exists: ' + o.problems.filter(p => p.level !== 'none').map(p => p.evidence.toLowerCase()).filter((x, i, all) => all.indexOf(x) === i).join(', ') : 'You have no evidence of the problem yet, so ideas with evidence come first',
    ...(o.seen ? ['You say this is true on your page: ' + o.idea.experiment.prerequisite.replace(/^[A-Z](?=[a-z ])/, c => c.toLowerCase())] : []),
    ...(o.general ? ['“' + o.facts.find(f => f.label === PAGE_FACTS.action.label).text + '” is a general label that would fit almost any button'] : []),
    'It acts on ' + plural(o.problems.length, 'problem', 'problems') + ' you marked',
    ...(o.matches ? ['It suits how people use or reach the page'] : []),
    ...(o.facts.length ? ['You copied wording that it would change or depend on: ' + o.facts.map(f => f.label.toLowerCase()).join(', ')] : []),
    ...(o.seen ? [] : [needed.length ? (confirmed ? 'You showed that this is on the page: ' + needed.map(n => n.label.toLowerCase()).join('; ') : 'Still to confirm on the page: ' + needed.filter(n => !n.confirmed).map(n => n.label.toLowerCase()).join('; ')) : 'It needs nothing in particular on the page']),
    'Estimated effort: ' + o.idea.effort + ' (' + describeWork(o.idea.tailoring.work).toLowerCase() + ')'
  ];
}
export const ORDER_RULES = Object.freeze(['Problems you have evidence for', 'Ideas whose starting point you confirmed on the page', 'Ideas that act on more of your problems', 'Fit with devices and arrival', 'Ideas whose page elements you confirmed', 'Lower estimated effort']);

export function opportunities(value) {
  const ctx = validateContext(value), found = new Map(), unanswered = [];
  for (const { value: problem, label } of problemsFor(ctx).filter(p => Object.hasOwn(ctx.problems, p.value))) {
    let ideas = [];
    try { ideas = generateIdeas(briefFor(ctx, problem)); } catch (error) { if (error.message !== 'NO_APPLICABLE_TEMPLATE') throw error; }
    const own = ideas.filter(i => i.tailoring.role === 'fits-problem'), level = ctx.problems[problem];
    if (!own.length) unanswered.push({ value: problem, label });
    for (const idea of own) {
      const id = idea.attribution.templateId, entry = found.get(id), about = { value: problem, label, level, evidence: describeEvidence(level) };
      if (!entry) found.set(id, { templateId: id, problem, idea, problems: [about] });
      else {
        entry.problems.push(about);
        // Build the idea from the problem that has evidence, so its next step matches what is known.
        if (level !== 'none' && ctx.problems[entry.problem] === 'none') Object.assign(entry, { problem, idea });
      }
    }
  }
  const isFalse = o => ctx.seen[o.templateId] === 'no', setAside = [...found.values()].filter(isFalse).map(o => ({ templateId: o.templateId, title: o.idea.title, assumption: o.idea.experiment.prerequisite }));
  const rows = [...found.values()].filter(o => !isFalse(o)).map(o => {
    const needed = o.idea.attribution.elements.map(e => ({ label: e.name, confirmed: e.status === 'stated-by-author' }));
    // One match is always the problem itself.
    return { ...o, held: o.problems.some(p => p.level !== 'none'), seen: ctx.seen[o.templateId] === 'yes', matches: o.idea.tailoring.matchedAnswers.length - 1, needed, confirmed: needed.length > 0 && needed.every(n => n.confirmed), facts: factsFor(ctx, o.templateId), general: generalLabel(ctx, o.templateId) };
  });
  const keys = [o => o.held, o => o.seen, o => o.problems.length, o => o.matches, o => o.confirmed, o => -effortRank(o.idea.effort)];
  rows.sort((a, b) => keys.map(k => Number(k(b)) - Number(k(a))).find(x => x) ?? 0);
  return { context: ctx, unanswered, setAside, ideas: rows.map((o, i) => ({ ...o, order: i + 1, reasons: reasonsFor(o) })) };
}

export function describeContext(value) {
  const ctx = validateContext(value), stateText = { unknown: 'not confirmed', present: 'you say it is there', absent: 'you say it is missing' };
  return {
    problems: problemsFor(ctx).filter(p => Object.hasOwn(ctx.problems, p.value)).map(p => ({ label: p.label, evidence: describeEvidence(ctx.problems[p.value]) })),
    situation: situationFor(ctx).filter(s => ctx.situation[s.key] !== 'unknown').map(s => ({ question: s.question, answer: s.choices.find(c => c.value === ctx.situation[s.key]).label })),
    elements: Object.entries(ctx.elements).map(([key, state]) => ({ label: describeElement(key), state: copied(ctx, key) ? 'you copied its words' : stateText[state] })),
    page: Object.keys(ctx.page).filter(key => ctx.page[key]).map(key => ({ key, label: PAGE_FACTS[key].label, text: ctx.page[key] })),
    seen: Object.entries(ctx.seen).map(([id, answer]) => ({ templateId: id, statement: template[id].requires, answer }))
  };
}
