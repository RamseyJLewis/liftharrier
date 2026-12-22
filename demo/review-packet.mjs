// A local human-review artifact, not an automated evidence/quality score.
import {validateBrief,validateIdeas} from './core.mjs';
export const RUBRIC_VERSION='harrier-ideate-review/1';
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
 if(!draft||draft.schema!=='harrier-ideate-draft/2'||draft.mode!=='offline-template')throw Error('INVALID_REVIEW_DRAFT');
 const brief=validateBrief(draft.brief),ideas=validateIdeas(draft.ideas,brief);
 return [
 '# IdeateHarrier — Experiment review packet',
 '',
 'Status: UNREVIEWED — synthetic template hypotheses, not AI-generated or measured results.',
 'Rubric: '+RUBRIC_VERSION,
 '',
 '## Synthetic brief',
 '- Page type: '+md(brief.context),
 '- Goal: '+md(brief.goal),
 '- Friction: '+md(brief.friction),
 '',
 ...ideas.flatMap(idea=>[
  '## '+md(idea.title),'',
  '**Hypothesis:** '+md(idea.hypothesis),
  '**Control:** '+md(idea.control),
  '**Variant:** '+md(idea.variant),
  '**Primary / secondary metric:** '+md(idea.primaryMetric)+' / '+md(idea.secondaryMetric),
  '**Effort estimate:** '+md(idea.effort),
  '**Measurement:** '+md(idea.measurement),
  '**Rationale:** '+md(idea.rationale),
  '**Evidence / limits:** '+md(idea.evidence)+' '+md(idea.limitations),'',
  '### Practitioner review',
  ...CRITERIA.map(x=>'- [ ] '+x),
  '',
  'Decision: pending (accept / revise / reject)',''
 ]),
 'Do not launch an experiment until the responsible practitioner has reviewed the brief, plan, and decision rule.',''
 ].join('\n');
}
