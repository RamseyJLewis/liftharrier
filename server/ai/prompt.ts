// Builds the only text that a provider would ever receive. It comes from fixed strings chosen by
// the validated brief, so no page content, customer data or free text can enter the prompt.
import { DIRECTIONS, PROPOSAL_LIMITS, validateBrief } from '../../demo/core.mjs';
import { IDEA_RULES, NOT_SEEN, ROLE, detailLines, elementLines, goalNames, pageNames } from '../../demo/proposal-prompt.mjs';
import type { Brief, ModelRequest } from './contract.ts';

export const PROMPT_VERSION = 'harrier-lift-proposal-prompt/6';

const pages: Record<string, string> = pageNames, goals: Record<string, string> = goalNames;
const frictions: Record<string, string> = { clarity: 'the primary call to action may be unclear', trust: 'reassurance may be insufficient', effort: 'the interaction may take too much effort' };

const system = [ROLE, NOT_SEEN, 'Return exactly three clearly different proposals as JSON matching the schema, and nothing else.', ...IDEA_RULES].join('\n');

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
  const more = [...elementLines(brief.elements), ...detailLines(brief)].map(line => '\n' + line).join('');
  return Object.freeze({ promptVersion: PROMPT_VERSION, system, user: user + more, outputSchema, maxOutputTokens });
}
