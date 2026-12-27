// Builds the only text that a provider would ever receive. It comes from fixed strings chosen by
// the validated brief, so no page content, customer data or free text can enter the prompt.
import { DIRECTIONS, PROPOSAL_LIMITS, contextNotes, describeDetail, describeElement, validateBrief } from '../../demo/core.mjs';
import type { Brief, ModelRequest } from './contract.ts';

export const PROMPT_VERSION = 'harrier-lift-proposal-prompt/5';

const pages: Record<string, string> = { ecommerce: 'an e-commerce product page', saas: 'a SaaS landing page', content: 'a content page' };
const goals: Record<string, string> = { conversion: 'participant conversion rate', engagement: 'participant engagement rate', lead: 'participant lead completion rate' };
const frictions: Record<string, string> = { clarity: 'the primary call to action may be unclear', trust: 'reassurance may be insufficient', effort: 'the interaction may take too much effort' };

const system = [
  'You draft website experiment proposals for review by an experimentation practitioner.',
  'You have not seen the page, its visitors or any results. Never state or imply that you have.',
  'Return exactly three clearly different proposals as JSON matching the schema, and nothing else.',
  'Each variant is one isolated change that a team could build and compare with the current page.',
  'Each rationale is one assumption that a test could fail to support. Use "may", "might" or "could" and no numbers.',
  'In reasonSignal, name something to compare in both versions that shows whether the rationale holds, other than the primary metric or the guardrail. The change should plausibly move it through the rationale, but must not be built to guarantee the move. Both versions need the same chance to show it within a fixed time, so never use an event that exists only in the new version. In reasonDirection, say whether it should rise or fall.',
  'In requires, name what a person must confirm exists. In guardrail, name the main harm to monitor.',
  'Do not predict results, cite studies or other companies, promise outcomes, include links or markup, or propose designs that are deceptive, unfair to a group of people or lack consent.'
].join('\n');

const text = (maxLength: number) => ({ type: 'string', minLength: 1, maxLength });
const outputSchema = Object.freeze({
  type: 'object', additionalProperties: false, required: ['proposals'],
  properties: {
    proposals: {
      type: 'array', minItems: 3, maxItems: 3,
      items: {
        type: 'object', additionalProperties: false,
        required: [...Object.keys(PROPOSAL_LIMITS), 'reasonDirection', 'effort'],
        properties: {
          ...Object.fromEntries(Object.entries(PROPOSAL_LIMITS).map(([key, max]) => [key, text(max)])),
          reasonDirection: { type: 'string', enum: [...DIRECTIONS] },
          effort: { type: 'string', enum: ['low', 'medium', 'high'] }
        }
      }
    }
  }
});

export function buildRequest(input: Brief, maxOutputTokens: number): ModelRequest {
  const brief = validateBrief(input);
  // The evidence level is left out: it is self-reported and could invite invented support.
  const user = 'Page: ' + pages[brief.context] + '.\nPrimary metric: ' + goals[brief.goal] + '.\nSuspected friction: ' + frictions[brief.friction] + '.';
  const elements: Record<string, string> = brief.elements;
  const named = (state: string) => Object.keys(elements).filter(k => elements[k] === state).map(k => describeElement(k)).join('; ');
  const present = named('present'), absent = named('absent');
  const page = (present && '\nThe author says these exist: ' + present + '.') + (absent && '\nThe author says these are missing, so do not propose changes to them: ' + absent + '.');
  // Fixed question and answer labels, never free text.
  const scope = describeDetail('scope'), stated = contextNotes(brief).stated;
  const context = stated.filter(x => x.question !== scope).map(x => '\n' + x.question + ', according to the author: ' + x.answer + '.').join('')
    + stated.filter(x => x.question === scope).map(x => '\nPropose only changes of this kind: ' + x.answer + '.').join('');
  return Object.freeze({ promptVersion: PROMPT_VERSION, system, user: user + page + context, outputSchema, maxOutputTokens });
}
