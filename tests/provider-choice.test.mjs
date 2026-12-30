import test from 'node:test';
import assert from 'node:assert/strict';
import { createProviderChoice } from '../server/ai/provider-choice.ts';
import { createMockProvider } from '../server/ai/mock-providers.ts';
import { createGateway } from '../server/ai/gateway.ts';
import { createMemoryLedger } from '../server/ai/budget.ts';

const a = createMockProvider(), b = createMockProvider();
const offers = [{ provider: 'mock-one', model: 'small', adapter: a }, { provider: 'mock-two', model: 'small', adapter: b }];

test('a preference selects exactly one offered mock model and works with the existing gateway', async () => {
  const choice = createProviderChoice(offers);
  assert.equal(choice.select({ provider: 'mock-two', model: 'small' }), b);
  assert.deepEqual(choice.offered(), [{ provider: 'mock-one', model: 'small' }, { provider: 'mock-two', model: 'small' }]);
  const at = Date.UTC(2026, 11, 30), gateway = createGateway({ authorize: () => true, provider: choice.select({ provider: 'mock-one', model: 'small' }), ledger: createMemoryLedger({ principalDailyMicros: 1_000_000, dailyMicros: 2_000_000, monthlyMicros: 5_000_000 }), isEnabled: () => true, now: () => at });
  assert.equal((await gateway({ context: 'saas', goal: 'lead', friction: 'trust', evidence: 'none' }, new AbortController().signal, 'a')).length, 3);
});

test('anything else is refused, with no fallback and no echo of the value', () => {
  const { select } = createProviderChoice(offers); let ran = false;
  const accessor = Object.defineProperty({ model: 'small' }, 'provider', { enumerable: true, get() { ran = true; return 'mock-one'; } });
  for (const value of [undefined, null, 'mock-one/small', [], {}, { provider: 'mock-one' }, { provider: 'mock-one', model: 'large' }, { provider: 'MOCK-ONE', model: 'small' }, { provider: 'mock-one', model: 'small', key: 'dummy-credential' }, { provider: 'mock-one', model: 'small', endpoint: 'https://x.invalid' }, { provider: ['mock-one'], model: 'small' }, accessor])
    assert.throws(() => select(value), { message: 'UNSUPPORTED_MODEL' });
  assert.equal(ran, false);
});

test('paid, repeated, badly named or missing adapters stop the service from starting', () => {
  for (const bad of [[], [offers[0], offers[0]], [{ ...offers[0], adapter: { ...a, kind: 'paid' } }], [{ ...offers[0], model: 'a/b' }], [{ ...offers[0], provider: '' }], [{ ...offers[0], adapter: null }]])
    assert.throws(() => createProviderChoice(bad), { message: 'INVALID_SERVICE_CONFIG' });
});
