// The person's list of ideas. It lives in the page and in files that the person saves. A saved file holds
// answers and choices only. Every idea is built again when the file is opened, so text that LiftHarrier
// wrote cannot be changed in the file.
import { describeEvidence, describeReasonCheck, describeWork, measurementContract } from './core.mjs';
import { PAGE_FACTS, briefFor, describeContext, factsFor, opportunities, problemsFor, validateContext } from './opportunities.mjs';
import { ASSISTANTS, importedIdea, validateProvenance } from './portable.mjs';
import { PERSON_CHECKS } from './text-policy.mjs';
import { list, ownTextProblem, record } from './plain-data.mjs';

export const BACKLOG_SCHEMA = 'harrier-lift-backlog/2';
export const TICKETS_SCHEMA = 'harrier-lift-tickets/2';
export const MAX_ITEMS = 40;
export const MAX_BACKLOG_BYTES = 524_288;
export const STATUSES = Object.freeze({ candidate: 'Candidate', next: 'Next', later: 'Later', dropped: 'Dropped' });
export const OWN_FIELDS = Object.freeze({
  control: Object.freeze({ label: 'What the page says or does now', max: 300 }),
  variant: Object.freeze({ label: 'What your new version says or does', max: 300 }),
  notes: Object.freeze({ label: 'Notes', max: 500 })
});
const emptyOwn = () => ({ control: '', variant: '', notes: '' });
const code = 'INVALID_BACKLOG';
const idNumber = id => Number(/^LIFT-([1-9]\d{0,3})$/.exec(id)?.[1] ?? NaN);
const nextId = items => 'LIFT-' + (Math.max(0, ...items.map(i => idNumber(i.id))) + 1);
const pageKey = ctx => JSON.stringify([ctx.context, ctx.goal, ctx.page]);
const same = (a, b) => pageKey(a.context) === pageKey(b.context) && a.source.kind === b.source.kind
  && (a.source.kind === 'template' ? a.source.templateId === b.source.templateId : JSON.stringify(a.source.proposal) === JSON.stringify(b.source.proposal));

// Validates one stored item and rebuilds its idea. Anything unexpected is refused.
function checked(value) {
  const item = record(value, ['id', 'status', 'context', 'source', 'own'], code);
  if (typeof item.id !== 'string' || !idNumber(item.id) || typeof item.status !== 'string' || !Object.hasOwn(STATUSES, item.status)) throw Error(code);
  const context = validateContext(item.context), own = record(item.own, Object.keys(OWN_FIELDS), code);
  for (const [key, { max }] of Object.entries(OWN_FIELDS)) if (ownTextProblem(own[key], max)) throw Error('INVALID_OWN_TEXT');
  const kind = Object.getOwnPropertyDescriptor(item.source ?? {}, 'kind')?.value;
  let source;
  if (kind === 'template') {
    source = record(item.source, ['kind', 'templateId'], code);
    if (!opportunities(context).ideas.some(i => i.templateId === source.templateId)) throw Error(code);
  } else if (kind === 'imported') {
    const s = record(item.source, ['kind', 'problem', 'proposal', 'provenance', 'personChecked'], code);
    if (typeof s.problem !== 'string' || !Object.hasOwn(context.problems, s.problem) || s.personChecked !== true) throw Error(code);
    const provenance = validateProvenance(s.provenance, context, code);
    let idea; try { idea = importedIdea(context, s.problem, s.proposal); } catch { throw Error(code); }
    const p = s.proposal;
    source = { kind, problem: s.problem, provenance, personChecked: true, proposal: { title: idea.title, variant: idea.variant, rationale: idea.rationale, reasonSignal: p.reasonSignal, requires: p.requires, guardrail: p.guardrail, reasonDirection: p.reasonDirection, effort: idea.effort } };
  } else throw Error(code);
  return { id: item.id, status: item.status, context, source, own };
}

function add(items, context, source, own) {
  if (items.length >= MAX_ITEMS) throw Error('BACKLOG_FULL');
  const item = checked({ id: nextId(items), status: 'candidate', context, source, own: { ...emptyOwn(), ...own } });
  if (items.some(i => same(i, item))) throw Error('ALREADY_THERE');
  return [...items, item];
}
// Whole statements only. A text that is cut in the middle could change its meaning.
const fitting = (texts, max) => texts.reduce((all, t) => { const next = all ? all + '. ' + t : t; return next.length <= max ? next : all; }, '');
export function addTemplateIdea(items, context, templateId) {
  const facts = factsFor(validateContext(context), templateId);
  return add(items, context, { kind: 'template', templateId }, { control: fitting(facts.map(f => f.label + ': ' + f.text), OWN_FIELDS.control.max) });
}
// The person has to confirm that they read the idea against the list of checks. Code can't check that.
export function addImportedIdea(items, context, { problem, proposal }, provenance, personChecked) {
  if (personChecked !== true) throw Error('REVIEW_REQUIRED');
  return add(items, context, { kind: 'imported', problem, proposal, provenance, personChecked });
}
export function updateItem(items, id, change) {
  return items.map(i => i.id !== id ? i : checked({ ...i, ...(Object.hasOwn(change, 'status') ? { status: change.status } : {}), own: { ...i.own, ...(change.own ?? {}) } }));
}
export const removeItem = (items, id) => items.filter(i => i.id !== id);
export function moveItem(items, id, step) {
  const from = items.findIndex(i => i.id === id), to = from + step;
  if (from < 0 || to < 0 || to >= items.length) return items;
  const out = [...items]; out.splice(to, 0, ...out.splice(from, 1)); return out;
}

export const serializeBacklog = items => JSON.stringify({ schema: BACKLOG_SCHEMA, items }, null, 2) + '\n';
export function parseBacklog(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).byteLength > MAX_BACKLOG_BYTES) throw Error('BACKLOG_TOO_LARGE');
  let raw; try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { throw Error('NOT_JSON'); }
  const file = record(raw, ['schema', 'items'], code);
  if (file.schema !== BACKLOG_SCHEMA) throw Error('OTHER_VERSION');
  const items = list(file.items, MAX_ITEMS, code).map(checked);
  if (new Set(items.map(i => i.id)).size !== items.length || items.some((a, i) => items.slice(i + 1).some(b => same(a, b)))) throw Error(code);
  return items;
}

// One idea with everything a team needs to build and check the experiment.
export function ticket(value) {
  const item = checked(value), { context, source, own } = item, told = describeContext(context), template = source.kind === 'template';
  const row = template ? opportunities(context).ideas.find(i => i.templateId === source.templateId) : null;
  const idea = template ? row.idea : importedIdea(context, source.problem, source.proposal), brief = briefFor(context, template ? row.problem : source.problem);
  const problems = template ? row.problems.map(p => ({ label: p.label, evidence: p.evidence })) : [{ label: problemsFor(context).find(p => p.value === source.problem).label, evidence: describeEvidence(context.problems[source.problem]) }];
  const m = measurementContract(brief), limit = told.situation.find(s => s.question === 'What your team can change');
  return {
    id: item.id, status: STATUSES[item.status], title: idea.title, reviewStatus: 'unreviewed',
    source: template ? { writtenBy: 'LiftHarrier template', templateId: source.templateId } : { writtenBy: 'AI chat, pasted by the author', assistantStated: ASSISTANTS[source.provenance.assistant], promptVersion: source.provenance.promptVersion, checked: 'Known bad wording only. The author says they read it against the list of checks.' },
    problems, evidenceInspected: false, hypothesis: idea.hypothesis, control: idea.control, variant: idea.variant,
    yourWords: { control: own.control, variant: own.variant, notes: own.notes }, page: told.page.filter(f => !template || ['headline', 'audience'].includes(f.key) || PAGE_FACTS[f.key].fits.includes(source.templateId)).map(({ label, text }) => ({ label, text })),
    seenOnPage: template ? told.seen.filter(s => s.templateId === source.templateId).map(s => s.statement) : [], audienceAndLimits: told.situation,
    example: idea.tailoring?.example ? { about: idea.tailoring.example.about, control: idea.tailoring.example.control, variant: idea.tailoring.example.variant, ownerCheck: idea.tailoring.example.ownerCheck } : null,
    effort: idea.effort, work: template ? describeWork(idea.tailoring.work) : null, priorityReasons: row?.reasons ?? [],
    primaryMetric: idea.primaryMetric, secondaryMetric: idea.secondaryMetric, guardrail: idea.experiment.guardrail,
    confirmFirst: idea.experiment.prerequisite, reasonCheck: describeReasonCheck(idea.experiment.reasonCheck), nextStep: idea.experiment.nextStep,
    checks: [
      'The problem exists on this page, and the evidence for it is linked.', (row?.seen ? 'A second person confirmed this on the page: ' : 'This is in place: ') + idea.experiment.prerequisite.replace(/\.$/, '') + '.',
      'Control and new version are written out, and only one thing differs.', 'Baseline, smallest effect worth finding, sample size, duration and decision rule are fixed before launch.',
      'Tracking of the primary metric, the guardrail and the sign to check is tested in both versions.',
      ...(idea.tailoring?.example?.ownerCheck ? ['The person responsible for this information confirmed the exact wording.'] : []),
      ...(!template && limit ? ['The change stays within: ' + limit.answer + '.'] : []), ...(template ? [] : PERSON_CHECKS)
    ],
    measurement: { numerator: m.numerator, denominator: m.denominator, exposure: m.exposure, window: m.window, guardrails: m.guardrails, decision: m.decision, qa: m.qa },
    limits: idea.evidence + ' ' + idea.limitations
  };
}

const kept = items => items.filter(i => i.status !== 'dropped');
export const ticketsJson = items => JSON.stringify({ schema: TICKETS_SCHEMA, status: 'unreviewed', tickets: kept(items).map(ticket) }, null, 2) + '\n';
const md = s => String(s).replace(/[\\`*_{}[\]<>#|!~&]/g, '\\$&');
export function ticketsMarkdown(items) {
  return ['# Experiment tickets', '', 'Status: UNREVIEWED. Ideas are proposals, not results. LiftHarrier has not seen the page, its visitors or any data.', '',
    ...kept(items).map(ticket).flatMap(t => [
      '## ' + t.id + ': ' + md(t.title), '', md(t.hypothesis), '',
      '- **Status:** ' + t.status, '- **Written by:** ' + md(t.source.writtenBy) + (t.source.assistantStated ? ' (' + md(t.source.assistantStated) + ', as stated by the author). ' + md(t.source.checked) : ' ' + md(t.source.templateId)),
      ...t.problems.map(p => '- **Problem:** ' + md(p.label) + ' (' + md(p.evidence.toLowerCase()) + ', self-reported)'), '',
      '### What changes', '', '- **Control:** ' + md(t.yourWords.control || t.control), '- **New version:** ' + md(t.yourWords.variant || t.variant),
      ...(t.yourWords.variant ? ['- **Original idea:** ' + md(t.variant)] : []), ...(t.yourWords.notes ? ['- **Notes:** ' + md(t.yourWords.notes)] : []),
      ...(t.example && !t.yourWords.variant ? ['- **Invented example, ' + md(t.example.about) + ':** now: ' + md(t.example.control) + '. New: ' + md(t.example.variant) + '.'] : []),
      ...t.page.filter(f => !t.yourWords.control.includes(f.text)).map(f => '- **' + md(f.label) + ':** ' + md(f.text)), ...t.audienceAndLimits.map(s => '- **' + md(s.question) + ':** ' + md(s.answer)),
      '- **Estimated effort:** ' + t.effort + (t.work ? ' (' + md(t.work.toLowerCase()) + ')' : ''), '',
      '### Measurement (proposed, unverified)', '', '- **Primary metric:** ' + t.primaryMetric, '- **Secondary metric:** ' + t.secondaryMetric + ' (diagnostic)', '- **Guardrail:** ' + md(t.guardrail),
      '- **Sign to check the reason:** ' + md(t.reasonCheck), ...Object.entries({ numerator: 'Counted as success', denominator: 'Out of', exposure: 'Exposure', window: 'Time window', guardrails: 'Also protect', decision: 'Decision', qa: 'Tracking check' }).map(([key, label]) => '- **' + label + ':** ' + md(t.measurement[key])), '',
      '### Ready to build when', '', ...t.checks.map(c => '- [ ] ' + md(c)), '', '**Next step:** ' + md(t.nextStep), '', md(t.limits), ''
    ])].join('\n');
}
