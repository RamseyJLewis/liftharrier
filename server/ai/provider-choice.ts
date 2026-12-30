// Turns a person's stated preference into one adapter from a fixed list that the server owns.
// A preference holds names only. It never carries a key, an address or a price, and nothing falls back to another model.
import type { Provider } from './contract.ts';

export type Choice = Readonly<{ provider: string; model: string }>;
export type Offer = Choice & Readonly<{ adapter: Provider }>;

const NAME = /^[a-z0-9][a-z0-9.-]{0,63}$/;

export function createProviderChoice(offers: readonly Offer[]): Readonly<{ offered: () => Choice[]; select: (value: unknown) => Provider }> {
  const known = new Map<string, Offer>();
  for (const { provider, model, adapter } of offers) {
    const key = provider + '/' + model;
    // Paid adapters stay out here as well as in the gateway, until they are approved and reviewed.
    if (!NAME.test(provider) || !NAME.test(model) || known.has(key) || adapter?.kind !== 'mock' || typeof adapter.generate !== 'function') throw Error('INVALID_SERVICE_CONFIG');
    known.set(key, Object.freeze({ provider, model, adapter }));
  }
  if (known.size === 0) throw Error('INVALID_SERVICE_CONFIG');
  return Object.freeze({
    offered: () => [...known.values()].map(({ provider, model }) => ({ provider, model })),
    select(value) {
      const d = value !== null && typeof value === 'object' && !Array.isArray(value) ? Object.getOwnPropertyDescriptors(value) as Record<string, PropertyDescriptor> : {};
      const provider: unknown = d['provider']?.value, model: unknown = d['model']?.value;
      // Any extra field, such as a key or an address, refuses the whole preference.
      const offer = Reflect.ownKeys(d).length === 2 && typeof provider === 'string' && typeof model === 'string' ? known.get(provider + '/' + model) : undefined;
      if (!offer || offer.provider !== provider) throw Error('UNSUPPORTED_MODEL');
      return offer.adapter;
    }
  });
}
