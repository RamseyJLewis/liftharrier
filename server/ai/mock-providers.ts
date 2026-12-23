// Scripted providers for development and tests. They make no network call and cost nothing.
// Prices are invented round numbers that exercise the budget code. They are not vendor prices.
import { CONTEXTS, FRICTIONS, GOALS, templateProposals } from '../../demo/core.mjs';
import type { ModelRequest, ModelResult, Provider } from './contract.ts';
import { buildRequest } from './prompt.ts';

const price = Object.freeze({ inputMicrosPerMillion: 1_000_000, outputMicrosPerMillion: 5_000_000 });

const answers = new Map<string, string>();
for (const context of CONTEXTS) for (const goal of GOALS) for (const friction of FRICTIONS) {
  const brief = { context, goal, friction, evidence: 'none' };
  answers.set(buildRequest(brief, 1).user, JSON.stringify({ proposals: templateProposals(brief) }));
}

export const templateAnswer = (request: ModelRequest): string => {
  // The first three lines name the brief. This mock ignores the page elements that may follow.
  const answer = answers.get(request.user.split('\n').slice(0, 3).join('\n'));
  if (answer === undefined) throw Error('UNKNOWN_MOCK_REQUEST');
  return answer;
};

export function createMockProvider(respond: (request: ModelRequest, signal: AbortSignal) => Partial<ModelResult> | Promise<Partial<ModelResult>> = () => ({}), id = 'mock-template'): Provider {
  return Object.freeze({
    id, kind: 'mock', price,
    async generate(request: ModelRequest, signal: AbortSignal): Promise<ModelResult> {
      const answer = await respond(request, signal);
      return { status: 'completed', text: templateAnswer(request), usage: { inputTokens: 700, outputTokens: 400 }, ...answer };
    }
  });
}
