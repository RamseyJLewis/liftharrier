// Spending control. The full worst-case cost is reserved before a call and corrected afterwards.
import { boundedInt } from './contract.ts';
import type { Price } from './contract.ts';

export type BudgetLimits = Readonly<{ principalDailyMicros: number; dailyMicros: number; monthlyMicros: number }>;

// A production ledger must make reserve atomic across every running instance.
export type BudgetLedger = {
  // Returns a reservation ID, or null if any limit would be passed.
  reserve: (entry: { principal: string; micros: number; at: number }) => Promise<string | null>;
  // Records the actual cost in the period of the reservation, however late it arrives. A reservation
  // never settled stays charged in full. Repeating the same settlement is harmless. An unknown
  // reservation or a different second cost is an error, so no correction is dropped silently.
  settle: (id: string, actualMicros: number) => Promise<void>;
};

export function costMicros(price: Price, inputTokens: number, outputTokens: number): number {
  if (![inputTokens, outputTokens, price.inputMicrosPerMillion, price.outputMicrosPerMillion].every(n => Number.isSafeInteger(n) && n >= 0)) throw Error('INVALID_COST');
  // Exact integers: the product can pass 2^53, where ordinary numbers lose whole micro-dollars.
  const scaled = BigInt(inputTokens) * BigInt(price.inputMicrosPerMillion) + BigInt(outputTokens) * BigInt(price.outputMicrosPerMillion);
  const cost = Number((scaled + 999_999n) / 1_000_000n); // Rounds up.
  if (!Number.isSafeInteger(cost) || cost < 0) throw Error('INVALID_COST');
  return cost;
}

export const MAX_MICROS = 1_000_000_000_000;
// Months that hold spending, newest first. Counting months instead of elapsed time means that one
// wrong clock reading can remove at most the oldest month.
export const KEPT_MONTHS = 13;

export const periodsOf = (at: number) => { const iso = new Date(at).toISOString(); return { day: iso.slice(0, 10), month: iso.slice(0, 7) }; };

export function createMemoryLedger(limits: BudgetLimits): BudgetLedger & { totals: (at: number) => { day: number; month: number } } {
  for (const limit of [limits.principalDailyMicros, limits.dailyMicros, limits.monthlyMicros]) boundedInt(limit, 0, MAX_MICROS);
  let latestDay = '', next = 0;
  const entries = new Map<string, { principal: string; day: string; month: string; reserved: number; actual: number | null }>();
  const sum = (match: (e: { principal: string; day: string; month: string }) => boolean) => [...entries.values()].reduce((total, e) => match(e) ? total + (e.actual ?? e.reserved) : total, 0);
  return {
    async reserve({ principal, micros, at }) {
      boundedInt(micros, 0, MAX_MICROS);
      const now = periodsOf(at);
      // UTC days only move forward, so a clock that jumps back cannot reopen an earlier budget.
      if (now.day < latestDay) return null;
      latestDay = now.day;
      const months = [...new Set([...entries.values()].map(e => e.month).concat(now.month))].sort().reverse().slice(0, KEPT_MONTHS);
      for (const [id, e] of entries) if (!months.includes(e.month)) entries.delete(id);
      if (sum(e => e.month === now.month) + micros > limits.monthlyMicros || sum(e => e.day === now.day) + micros > limits.dailyMicros
        || sum(e => e.day === now.day && e.principal === principal) + micros > limits.principalDailyMicros) return null;
      const id = 'reservation-' + (++next);
      entries.set(id, { principal, ...now, reserved: micros, actual: null });
      return id;
    },
    async settle(id, actualMicros) {
      boundedInt(actualMicros, 0, MAX_MICROS);
      const entry = entries.get(id);
      if (!entry) throw Error('RESERVATION_UNKNOWN');
      if (entry.actual !== null && entry.actual !== actualMicros) throw Error('RESERVATION_SETTLED');
      entry.actual = actualMicros;
    },
    totals(at) { const now = periodsOf(at); return { day: sum(e => e.day === now.day), month: sum(e => e.month === now.month) }; }
  };
}
