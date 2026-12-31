// Synthetic, consent-previewed inputs only. No arbitrary page text or identifiers.
import { ELEMENTS, ELEMENT_STATES, effortRank, eligibleIds, relevantElements, ruledOut, selectTemplates } from './templates.mjs';
import { DETAILS, contextNotes, describeDetail, detailChoices, fitScore, problemFit, scopeCheck, tailor } from './context.mjs';
import { textProblems, nearDuplicate } from './text-policy.mjs';

const pageLabels = Object.freeze({ ecommerce: 'product page', saas: 'SaaS landing page', content: 'content page' });
const metricMap = Object.freeze({
  conversion: Object.freeze(['Conversion rate', 'Primary CTA click rate']),
  engagement: Object.freeze(['Engagement rate', 'Primary CTA click rate']),
  lead: Object.freeze(['Lead completion rate', 'Form start rate'])
});
const frictionLabels = Object.freeze({
  clarity: 'Unclear primary call to action',
  trust: 'Insufficient reassurance',
  effort: 'High interaction effort'
});

// What the person says they already hold. LiftHarrier never sees or checks that evidence.
const evidenceLevels = Object.freeze({
  none: Object.freeze({
    label: 'No evidence yet', action: 'gather-evidence-first',
    nextStep: 'Collect authorized evidence that this friction exists before committing build effort.'
  }),
  qualitative: Object.freeze({
    label: 'Qualitative evidence', action: 'quantify-then-plan',
    nextStep: 'Measure how many eligible participants meet this friction, then plan the experiment.'
  }),
  analytics: Object.freeze({
    label: 'Analytics evidence', action: 'confirm-cause-then-plan',
    nextStep: 'Check the cause with qualitative review, because analytics show where a problem occurs but not why.'
  }),
  'prior-test': Object.freeze({
    label: 'Earlier experiment', action: 'plan-confirmatory-test',
    nextStep: 'Compare the earlier population, change and metric with this one, then plan a new confirmatory experiment.'
  })
});

export const BRIEF_SCHEMA = 'harrier-ideate-brief/5';
export const DRAFT_SCHEMA = 'harrier-ideate-draft/8';
export const MEASUREMENT_SCHEMA = 'harrier-ideate-measurement/3';
export const CONTEXTS = Object.freeze(Object.keys(pageLabels));
export const GOALS = Object.freeze(Object.keys(metricMap));
export const FRICTIONS = Object.freeze(Object.keys(frictionLabels));
export const EVIDENCE_LEVELS = Object.freeze(Object.keys(evidenceLevels));
export const MAX_REQUEST_BYTES = 2048;
export const MAX_RESPONSE_BYTES = 16_384;

const evidenceStatement = 'Hypothesis only; validate with an authorized experiment.';
const limitations = 'No page, customer or conversion data was observed. Confirm the element exists and pre-specify measurement, sample size and decision rule.';

function strictRecord(value, keys, code = 'INVALID_SCHEMA') {
  if (!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) throw Error(code);
  const descriptors = Object.getOwnPropertyDescriptors(value), actual = Reflect.ownKeys(descriptors);
  if (actual.length !== keys.length || actual.some(k => typeof k !== 'string' || !keys.includes(k) || !Object.hasOwn(descriptors[k], 'value') || !descriptors[k].enumerable)) throw Error(code);
  return Object.fromEntries(actual.map(k => [k, descriptors[k].value]));
}

function strictList(value, min, max, code) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length < min || value.length > max) throw Error(code);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(descriptors).length !== value.length + 1) throw Error(code);
  return Array.from({ length: value.length }, (_, i) => {
    if (!descriptors[i] || !Object.hasOwn(descriptors[i], 'value')) throw Error(code);
    return descriptors[i].value;
  });
}

// elements and details are optional. Anything the author has not stated is unknown, never assumed.
export function validateBrief(value) {
  const has = key => value !== null && typeof value === 'object' && Object.hasOwn(value, key);
  const stated = has('elements'), detailed = has('details');
  const b = strictRecord(value, ['context', 'goal', 'friction', 'evidence', ...(stated ? ['elements'] : []), ...(detailed ? ['details'] : [])]);
  if (!CONTEXTS.includes(b.context) || !GOALS.includes(b.goal) || !FRICTIONS.includes(b.friction) || !EVIDENCE_LEVELS.includes(b.evidence)) throw Error('INVALID_BRIEF');
  const brief = { context: b.context, goal: b.goal, friction: b.friction, evidence: b.evidence }, keys = relevantElements(brief);
  const elements = stated ? strictRecord(b.elements, keys) : {};
  if (stated && keys.some(k => !ELEMENT_STATES.includes(elements[k]))) throw Error('INVALID_BRIEF');
  const details = detailed ? strictRecord(b.details, DETAILS) : {}, choices = detailChoices(brief, eligibleIds(brief));
  if (detailed && DETAILS.some(k => details[k] !== 'unknown' && !choices[k].some(c => c.value === details[k]))) throw Error('INVALID_BRIEF');
  return {
    ...brief,
    elements: Object.fromEntries(keys.map(k => [k, elements[k] ?? 'unknown'])),
    details: Object.fromEntries(DETAILS.map(k => [k, details[k] ?? 'unknown']))
  };
}

export function previewBrief(input) {
  return { schema: BRIEF_SCHEMA, source: 'synthetic-fixture', brief: validateBrief(input) };
}

export function approveBrief(preview, approved) {
  const b = strictRecord(preview, ['schema', 'source', 'brief']);
  if (approved !== true || b.schema !== BRIEF_SCHEMA || b.source !== 'synthetic-fixture') throw Error('APPROVAL_REQUIRED');
  return { ...previewBrief(b.brief), approved: true };
}

export function validateApprovedBrief(input) {
  const b = strictRecord(input, ['schema', 'source', 'brief', 'approved']);
  return approveBrief({ schema: b.schema, source: b.source, brief: b.brief }, b.approved);
}

// A proposal is the only part of a hypothesis that a template or a future model may author.
// Metrics, evidence status, ordering and next steps are always added by trusted code below.
export const PROPOSAL_LIMITS = Object.freeze({ title: 100, variant: 300, rationale: 300, reasonSignal: 200, requires: 200, guardrail: 200 });
const proposalKeys = Object.freeze([...Object.keys(PROPOSAL_LIMITS), 'reasonDirection', 'effort']);
export const DIRECTIONS = Object.freeze(['rise', 'fall']);
const metricNames = Object.values(metricMap).flat();
// A sign that repeats the harm or the metric cannot show whether the reason holds.
export const signalRepeats = p => nearDuplicate(p.reasonSignal, p.guardrail) || metricNames.some(m => nearDuplicate(p.reasonSignal, m));

// One to three: when little fits the page, fewer ideas are better than padding.
export function validateProposals(raw) {
  const code = 'INVALID_PROPOSAL';
  const clean = strictList(raw, 1, 3, code).map(item => {
    const p = strictRecord(item, proposalKeys, code);
    if (!['low', 'medium', 'high'].includes(p.effort) || !DIRECTIONS.includes(p.reasonDirection)) throw Error(code);
    for (const [key, max] of Object.entries(PROPOSAL_LIMITS)) if (textProblems(p[key], max).length) throw Error(code);
    if (!/\b(?:may|might|could)\b/.test(p.rationale) || /\d/.test(p.rationale) || signalRepeats(p)) throw Error(code);
    return Object.fromEntries(proposalKeys.map(k => [k, p[k]]));
  });
  for (const [a, b] of [[0, 1], [0, 2], [1, 2]].filter(pair => pair[1] < clean.length)) {
    for (const key of ['title', 'variant']) if (nearDuplicate(clean[a][key], clean[b][key])) throw Error(code);
  }
  return clean;
}

const lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
const trimStop = s => s.replace(/\.$/, '');

function assemble(brief, items, authoredBy) {
  const [primaryMetric, secondaryMetric] = metricMap[brief.goal];
  const evidence = evidenceLevels[brief.evidence];
  // Text that LiftHarrier did not write is never said to fit the context.
  const fit = item => item.templateId ? fitScore(brief.details, item.templateId) : 0, fitted = items.some(fit);
  return items
    .map((item, index) => ({ ...item, index }))
    .sort((a, b) => fit(b) - fit(a) || effortRank(a.proposal.effort) - effortRank(b.proposal.effort) || a.index - b.index)
    .map(({ proposal: p, templateId, needs }, i) => ({
      id: i + 1,
      title: p.title,
      hypothesis: 'If we ' + lowerFirst(trimStop(p.variant)) + ' on the ' + pageLabels[brief.context] + ', then ' + primaryMetric.toLowerCase() + ' may improve because ' + lowerFirst(trimStop(p.rationale)) + '.',
      control: 'Existing experience (confirm in QA)',
      variant: p.variant,
      primaryMetric,
      secondaryMetric,
      effort: p.effort,
      rationale: p.rationale,
      priority: {
        order: i + 1,
        basis: fitted
          ? 'Ordered by fit with your answers, then by estimated effort. Expected impact is unknown, so confirm the order with evidence and local cost.'
          : 'Ordered by estimated effort only. Expected impact is unknown, so confirm the order with evidence and local cost.'
      },
      attribution: {
        authoredBy,
        templateId,
        friction: { value: brief.friction, source: 'selected-in-brief' },
        evidence: { level: brief.evidence, source: 'self-reported', inspected: false },
        elements: needs && needs.map(k => ({ name: ELEMENTS[k], status: brief.elements[k] === 'present' ? 'stated-by-author' : 'unknown', inspected: false })),
        rationale: 'assumption',
        notObserved: ['page element', 'participant behavior', 'baseline rate']
      },
      experiment: {
        design: 'Two arms, one isolated change, participant-level randomization.',
        prerequisite: p.requires,
        guardrail: p.guardrail,
        reasonCheck: { signal: p.reasonSignal, expected: p.reasonDirection, status: 'proposed-unverified' },
        action: evidence.action,
        nextStep: evidence.nextStep,
        ifNotSupported: 'Do not roll out on this result. Report an inconclusive result as inconclusive and record what was learned.'
      },
      tailoring: templateId && tailor(brief, templateId),
      scopeCheck: scopeCheck(brief, templateId),
      evidence: evidenceStatement,
      limitations
    }));
}

// Combine untrusted proposals with trusted fields. Templates are not accepted here:
// text from outside this file can never be labeled as template-authored.
export function assembleProposals(raw, brief) {
  const b = validateBrief(brief);
  const ideas = assemble(b, validateProposals(raw).map(proposal => ({ proposal, templateId: null, needs: null })), 'external-proposal');
  if (new TextEncoder().encode(JSON.stringify(ideas)).byteLength > MAX_RESPONSE_BYTES) throw Error('INVALID_PROPOSAL');
  return ideas;
}

export function templateProposals(value) {
  const templates = selectTemplates(validateBrief(value));
  if (templates.length === 0) throw Error('NO_APPLICABLE_TEMPLATE');
  return templates.map(x => Object.fromEntries(proposalKeys.map(k => [k, x[k]])));
}

export function generateIdeas(value) {
  const brief = validateBrief(value), templates = selectTemplates(brief);
  const proposals = validateProposals(templateProposals(brief));
  return assemble(brief, proposals.map((proposal, i) => ({ proposal, templateId: templates[i].id, needs: templates[i].needs })), 'template');
}

// Proposed measurement contract, never a claim of verified event coverage.
// Numerators use unique randomized participants and a pre-specified window.
export function measurementContract(value) {
  const { context, goal } = validateBrief(value);
  const [primaryMetric, secondaryMetric] = metricMap[goal];
  const event = {
    conversion: 'completing the pre-defined conversion event',
    engagement: 'completing the pre-defined qualifying engagement event',
    lead: 'completing the pre-defined successful lead submission'
  }[goal];
  const secondaryEvent = goal === 'lead' ? 'starting the designated form' : 'clicking the designated primary CTA';
  return {
    schema: MEASUREMENT_SCHEMA,
    status: 'proposed-unverified',
    primaryMetric,
    numerator: 'Unique eligible randomized participants ' + event + ' within the pre-specified window.',
    secondaryMetric,
    secondaryNumerator: 'Unique eligible randomized participants ' + secondaryEvent + ' within the same defined window.',
    secondaryUse: 'Diagnostic only. A change in the secondary metric does not replace the primary decision.',
    denominator: 'All eligible randomized participants by assigned arm (intention-to-treat); define eligibility and assignment before launch.',
    comparability: 'This is a per-participant rate. Analytics tools often report a session-based rate under the same name, so do not reuse that rate as the baseline.',
    exposure: 'If many assigned participants never reach the changed element, the measured effect is diluted. Define an arm-independent trigger before launch, or plan for the dilution.',
    window: 'Not selected. Pre-specify the follow-up/attribution window and consistent observation cutoff before launch.',
    guardrails: {
      conversion: 'Include order or sign-up quality such as cancellations and refunds, plus performance, errors and accessibility; set thresholds before launch.',
      engagement: 'Include exits, complaints and the business outcome that engagement is meant to support, plus performance and accessibility; set thresholds before launch.',
      lead: 'Include the proportion of leads that are valid and relevant, plus performance, errors and accessibility; set thresholds before launch.'
    }[goal],
    qa: 'Verify assignment, stable identifiers in an authorized environment, event deduplication, missing events, consent and sample ratio; no actual event names are verified.',
    contextCheck: {
      ecommerce: 'Verify the selected action exists on the product page and that the success event is deduplicated across checkout/navigation.',
      saas: 'Verify the landing-page action and downstream success event; confirm eligibility and cross-page assignment continuity.',
      content: 'Verify the content-page action and that the qualifying event represents meaningful behavior rather than an automatic page load.'
    }[context],
    decision: 'Pre-specify baseline, minimum detectable effect, alpha, power, allocation and fixed horizon; do not stop early because an interim result looks favorable.',
    reasonCheck: 'Each sign to check a reason is a proposal: the event or survey it needs is unverified and may not exist. Before launch, define it the same way in both arms, with a fixed window and the same chance to be measured. Report by arm how many assigned participants had that chance and how many answered. Someone who had no chance or did not answer is missing, not a no. A sign can also move for another reason, such as fewer page interactions. A move in the expected direction fits the reason but does not prove it. No clear move leaves the reason unconfirmed, not disproved: check precision, power and missing answers first.',
    multiplicity: 'Test one hypothesis at a time, or plan a multiple-comparison correction before running several against the same metric.'
  };
}

// The notes for a brief, and whether the ideas act on the problem that the author describes.
export const draftContext = (brief, ideas) => ({ ...contextNotes(brief), problemFit: problemFit(brief, ideas) });

export function localDraft(input) {
  const { brief } = validateApprovedBrief(input), ideas = generateIdeas(brief);
  return { schema: DRAFT_SCHEMA, mode: 'offline-template', brief, context: draftContext(brief, ideas), measurement: measurementContract(brief), ideas };
}

// Structural equality that never runs accessors and rejects anything that is not plain JSON data.
function sameData(actual, expected) {
  if (expected === null || typeof expected !== 'object') return actual === expected;
  if (!actual || typeof actual !== 'object' || Array.isArray(actual) !== Array.isArray(expected)) return false;
  if (![Object.prototype, null, Array.prototype].includes(Object.getPrototypeOf(actual))) return false;
  const a = Object.getOwnPropertyDescriptors(actual), e = Object.getOwnPropertyDescriptors(expected);
  const keys = Reflect.ownKeys(a);
  return keys.length === Reflect.ownKeys(e).length && keys.every(k => Object.hasOwn(e, k) && Object.hasOwn(a[k], 'value') && a[k].enumerable === e[k].enumerable && sameData(a[k].value, e[k].value));
}

// An offline-template draft is deterministic, so any difference means the text was changed elsewhere.
export function validateLocalDraft(value) {
  const d = strictRecord(value, ['schema', 'mode', 'brief', 'context', 'measurement', 'ideas']);
  if (d.schema !== DRAFT_SCHEMA || d.mode !== 'offline-template') throw Error('INVALID_REVIEW_DRAFT');
  const expected = localDraft(approveBrief(previewBrief(d.brief), true));
  if (!sameData(d.measurement, expected.measurement)) throw Error('INVALID_MEASUREMENT_CONTRACT');
  if (!sameData(d.context, expected.context) || !sameData(d.ideas, expected.ideas)) throw Error('INVALID_REVIEW_DRAFT');
  return expected;
}

export const describeEvidence = level => evidenceLevels[level].label;
export const describeFriction = friction => frictionLabels[friction];
export const describeReasonCheck = ({ signal, expected }) => signal.replace(/\.$/, '') + ' (expected to ' + expected + ')';
export const describeElement = key => ELEMENTS[key];
export const elementsFor = value => relevantElements(validateBrief(value));
export const countRuledOut = value => ruledOut(validateBrief(value));
export { contextNotes, describeDetail };
export const detailsFor = value => { const brief = validateBrief(value); return detailChoices(brief, eligibleIds(brief)); };
const workLabels = Object.freeze({ wording: 'Changes existing text', text: 'Adds short text', layout: 'Adds, moves or restyles content', code: 'Changes how the page or form works' });
// Shown when no idea acts on the problem that the author described.
export const noMatchText = ({ answer, status }) => status === 'no-match' ? 'No template that you can use acts on “' + answer + '”. These ideas are only alternative starting points.' : '';
export const describeWork = work => workLabels[work];
