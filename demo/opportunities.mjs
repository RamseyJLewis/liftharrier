// One page, several problems. Each problem has its own evidence, and every idea comes from the existing
// templates through the same brief that the public page uses. The order follows fixed rules that are shown.
// It is not a score, and it predicts nothing.
import { CONTEXTS, EVIDENCE_LEVELS, FRICTIONS, GOALS, describeDetail, describeElement, describeEvidence, describeWork, detailsFor, elementsFor, generateIdeas, validateBrief } from './core.mjs';
import { effortRank } from './templates.mjs';
import { ownTextProblem, record } from './plain-data.mjs';

export const CONTEXT_SCHEMA = 'harrier-lift-context/1';
export const SITUATION = Object.freeze(['offer', 'device', 'arrival', 'scope']);
// Short facts about the page in the person's own words. Used as "now" text and never checked by LiftHarrier.
export const PAGE_FACTS = Object.freeze({
  action: Object.freeze({ label: 'Text on the main button', max: 60 }),
  headline: Object.freeze({ label: 'Main headline', max: 120 }),
  audience: Object.freeze({ label: 'Who the page is for', max: 120 })
});
const FACT_FITS = Object.freeze({
  action: Object.freeze(['clarity/cta-copy', 'clarity/visual-hierarchy', 'trust/reassurance', 'trust/next-steps', 'effort/reachable-action']),
  headline: Object.freeze(['clarity/value-proposition', 'clarity/page-summary', 'trust/authorship', 'trust/disclosure']),
  audience: Object.freeze([])
});
const bad = 'INVALID_CONTEXT';
const base = ({ context, goal }, friction) => ({ context, goal, friction, evidence: 'none' });

// Every problem that at least one template for this page and goal can act on.
export function problemsFor(page) {
  return FRICTIONS.flatMap(friction => detailsFor(base(page, friction)).symptom.map(({ value, label }) => ({ value, label, friction })));
}
export const situationFor = page => { const all = detailsFor(base(page, FRICTIONS[0])); return SITUATION.map(key => ({ key, question: describeDetail(key), choices: all[key] })); };
export const elementsAsked = (page, problems) => [...new Set(problemsFor(page).filter(p => Object.hasOwn(problems, p.value)).flatMap(p => elementsFor(base(page, p.friction))))];

export function briefFor(ctx, problem) {
  const { friction } = problemsFor(ctx).find(p => p.value === problem);
  const brief = { ...base(ctx, friction), evidence: ctx.problems[problem] };
  return validateBrief({ ...brief, elements: Object.fromEntries(elementsFor(brief).map(k => [k, ctx.elements[k]])), details: { ...ctx.situation, symptom: problem } });
}

export function validateContext(value) {
  const c = record(value, ['schema', 'context', 'goal', 'problems', 'situation', 'elements', 'page'], bad);
  if (c.schema !== CONTEXT_SCHEMA || !CONTEXTS.includes(c.context) || !GOALS.includes(c.goal)) throw Error(bad);
  const page = { context: c.context, goal: c.goal }, known = problemsFor(page).map(p => p.value);
  const marked = c.problems && typeof c.problems === 'object' ? Object.keys(c.problems) : [];
  if (marked.some(p => !known.includes(p))) throw Error(bad);
  const problems = record(c.problems, known.filter(p => marked.includes(p)), bad);
  if (Object.values(problems).some(level => !EVIDENCE_LEVELS.includes(level))) throw Error(bad);
  const elements = record(c.elements, elementsAsked(page, problems), bad), situation = record(c.situation, SITUATION, bad), facts = record(c.page, Object.keys(PAGE_FACTS), bad);
  for (const [key, { max }] of Object.entries(PAGE_FACTS)) if (ownTextProblem(facts[key], max)) throw Error('INVALID_PAGE_TEXT');
  const ctx = { schema: CONTEXT_SCHEMA, ...page, problems, situation, elements, page: facts };
  if (!SITUATION.every(key => situation[key] === 'unknown' || situationFor(page).find(s => s.key === key).choices.some(x => x.value === situation[key]))) throw Error(bad);
  try { for (const problem of Object.keys(problems)) briefFor(ctx, problem); } catch { throw Error(bad); }
  return ctx;
}

export const factsFor = (ctx, templateId) => Object.entries(FACT_FITS).filter(([key, ids]) => ctx.page[key] && ids.includes(templateId)).map(([key]) => ({ label: PAGE_FACTS[key].label, text: ctx.page[key] }));

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
// Reasons in the order in which they count.
function reasonsFor(o) {
  const { confirmed, needed } = o;
  return [
    o.held ? 'You have evidence that the problem exists: ' + o.problems.filter(p => p.level !== 'none').map(p => p.evidence.toLowerCase()).filter((x, i, all) => all.indexOf(x) === i).join(', ') : 'You have no evidence of the problem yet, so ideas with evidence come first',
    'It acts on ' + plural(o.problems.length, 'problem', 'problems') + ' you marked',
    ...(o.matches ? ['It suits how people use or reach the page'] : []),
    needed.length ? (confirmed ? 'You confirmed what it needs on the page' : 'Still to confirm on the page: ' + needed.filter(n => !n.confirmed).map(n => n.label.toLowerCase()).join('; ')) : 'It needs nothing in particular on the page',
    'Estimated effort: ' + o.idea.effort + ' (' + describeWork(o.idea.tailoring.work).toLowerCase() + ')'
  ];
}
export const ORDER_RULES = Object.freeze(['Problems you have evidence for', 'Ideas that act on more of your problems', 'Fit with devices and arrival', 'Ideas whose page elements you confirmed', 'Lower estimated effort']);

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
  const rows = [...found.values()].map(o => {
    const needed = o.idea.attribution.elements.map(e => ({ label: e.name, confirmed: e.status === 'stated-by-author' }));
    // One match is always the problem itself.
    return { ...o, held: o.problems.some(p => p.level !== 'none'), matches: o.idea.tailoring.matchedAnswers.length - 1, needed, confirmed: needed.length > 0 && needed.every(n => n.confirmed), facts: factsFor(ctx, o.templateId) };
  });
  const keys = [o => o.held, o => o.problems.length, o => o.matches, o => o.confirmed, o => -effortRank(o.idea.effort)];
  rows.sort((a, b) => keys.map(k => Number(k(b)) - Number(k(a))).find(x => x) ?? 0);
  return { context: ctx, unanswered, ideas: rows.map((o, i) => ({ ...o, order: i + 1, reasons: reasonsFor(o) })) };
}

export function describeContext(value) {
  const ctx = validateContext(value), stateText = { unknown: 'not confirmed', present: 'you say it is there', absent: 'you say it is missing' };
  return {
    problems: problemsFor(ctx).filter(p => Object.hasOwn(ctx.problems, p.value)).map(p => ({ label: p.label, evidence: describeEvidence(ctx.problems[p.value]) })),
    situation: situationFor(ctx).filter(s => ctx.situation[s.key] !== 'unknown').map(s => ({ question: s.question, answer: s.choices.find(c => c.value === ctx.situation[s.key]).label })),
    elements: Object.entries(ctx.elements).map(([key, state]) => ({ label: describeElement(key), state: stateText[state] })),
    page: Object.entries(PAGE_FACTS).filter(([key]) => ctx.page[key]).map(([key, { label }]) => ({ label, text: ctx.page[key] }))
  };
}
