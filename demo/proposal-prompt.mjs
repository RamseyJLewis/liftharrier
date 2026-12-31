// Wording that every request for proposals shares, whether the mock gateway or a person's own AI chat receives it.
// One source, so the rules cannot drift apart. Everything here is a fixed string chosen by a validated brief.
import { contextNotes, describeDetail, describeElement } from './core.mjs';

export const pageNames = Object.freeze({ ecommerce: 'an e-commerce product page', saas: 'a SaaS landing page', content: 'a content page' });
export const goalNames = Object.freeze({ conversion: 'participant conversion rate', engagement: 'participant engagement rate', lead: 'participant lead completion rate' });
export const ROLE = 'You draft website experiment proposals for review by an experimentation practitioner.';
export const NOT_SEEN = 'You have not seen the page, its visitors or any results. Never state or imply that you have.';
export const IDEA_RULES = Object.freeze([
  'Each variant is one isolated change that a team could build and compare with the current page.',
  'Each rationale is one assumption that a test could fail to support. Use "may", "might" or "could" and no numbers.',
  'In reasonSignal, name something to compare in both versions that shows whether the rationale holds, other than the primary metric or the guardrail. The change should plausibly move it through the rationale, but must not be built to guarantee the move. Both versions need the same chance to show it within a fixed time, so never use an event that exists only in the new version. In reasonDirection, say whether it should rise or fall.',
  'In requires, name what a person must confirm exists. In guardrail, name the main harm to monitor.',
  'Do not predict results, cite studies or other companies, promise outcomes, include links or markup, or propose designs that are deceptive, unfair to a group of people or lack consent.'
]);

export function elementLines(elements) {
  const named = state => Object.keys(elements).filter(k => elements[k] === state).map(k => describeElement(k)).join('; ');
  const present = named('present'), absent = named('absent');
  return [
    ...(present ? ['The author says these exist: ' + present + '.'] : []),
    ...(absent ? ['The author says these are missing, so do not propose changes to them: ' + absent + '.'] : [])
  ];
}
// Fixed question and answer labels, never free text. What the team can change comes last, as an instruction.
export function detailLines(brief, skip = []) {
  const scope = describeDetail('scope'), stated = contextNotes(brief).stated.filter(x => !skip.includes(x.question));
  return [
    ...stated.filter(x => x.question !== scope).map(x => x.question + ', according to the author: ' + x.answer + '.'),
    ...stated.filter(x => x.question === scope).map(x => 'Propose only changes of this kind: ' + x.answer + '.')
  ];
}
