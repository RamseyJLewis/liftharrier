// A local human-review artifact, not an automated evidence/quality score.
import {validateLocalDraft,describeEvidence,describeFriction} from './core.mjs';
export const RUBRIC_VERSION='harrier-ideate-review/2';
export const CRITERIA=Object.freeze([
 'Confirm the selected friction is supported by authorized observations.',
 'Confirm the existing control and proposed variant are distinct and feasible.',
 'Confirm the primary metric matches the goal, with eligibility and denominator defined.',
 'Pre-specify allocation, sample size, decision rule and guardrails.',
 'Review accessibility, privacy, consent and unintended effects.',
 'Check that the hypothesis is not presented as measured lift or a guaranteed winner.'
]);
const md=s=>String(s).replace(/[\\`*_{}\[\]<>#|!]/g,'\\$&');
export function reviewPacket(draft){
 const {brief,ideas,measurement}=validateLocalDraft(draft);
 return [
 '# LiftHarrier — Experiment review packet',
 '',
 'Status: UNREVIEWED — synthetic template hypotheses, not AI-generated or measured results.',
 'Rubric: '+RUBRIC_VERSION,
 '',
 '## Synthetic brief',
 '- Page type: '+md(brief.context),
 '- Goal: '+md(brief.goal),
 '- Suspected friction: '+md(describeFriction(brief.friction)),
 '- Evidence held by the author (self-reported, not inspected): '+md(describeEvidence(brief.evidence)),
 '',
 '## Proposed measurement contract (unverified)',
 '- Primary metric: '+md(measurement.primaryMetric),
 '- Primary numerator: '+md(measurement.numerator),
 '- Secondary metric: '+md(measurement.secondaryMetric),
 '- Secondary numerator: '+md(measurement.secondaryNumerator),
 '- Secondary metric use: '+md(measurement.secondaryUse),
 '- Denominator: '+md(measurement.denominator),
 '- Comparability: '+md(measurement.comparability),
 '- Exposure: '+md(measurement.exposure),
 '- Attribution window: '+md(measurement.window),
 '- Guardrails: '+md(measurement.guardrails),
 '- Instrumentation QA: '+md(measurement.qa),
 '- Context check: '+md(measurement.contextCheck),
 '- Decision plan: '+md(measurement.decision),
 '- Multiple hypotheses: '+md(measurement.multiplicity),
 '',
 ...ideas.flatMap(idea=>[
  '## '+md(idea.title),'',
  '**Hypothesis:** '+md(idea.hypothesis),
  '**Control:** '+md(idea.control),
  '**Variant:** '+md(idea.variant),
  '**Primary / secondary metric:** '+md(idea.primaryMetric)+' / '+md(idea.secondaryMetric),
  '**Effort estimate:** '+md(idea.effort),
  '**Measurement:** '+md(idea.measurement),
  '**Rationale (assumption):** '+md(idea.rationale),
  '**Source:** template '+md(idea.attribution.templateId)+'; friction selected in the brief',
  '**Not observed:** '+md(idea.attribution.notObserved.join(', ')),
  '**Confirm first:** '+md(idea.experiment.prerequisite),
  '**Guardrail for this change:** '+md(idea.experiment.guardrail),
  '**Suggested next step:** '+md(idea.experiment.nextStep),
  '**If not supported:** '+md(idea.experiment.ifNotSupported),
  '**Order:** '+idea.priority.order+'. '+md(idea.priority.basis),
  '**Evidence / limits:** '+md(idea.evidence)+' '+md(idea.limitations),'',
  '### Practitioner review',
  ...CRITERIA.map(x=>'- [ ] '+x),
  '',
  'Decision: pending (accept / revise / reject)',''
 ]),
 'Do not launch an experiment until the responsible practitioner has reviewed the brief, plan, and decision rule.',''
 ].join('\n');
}
