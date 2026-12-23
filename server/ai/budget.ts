// Spending control. The full worst-case cost is reserved before a call and corrected afterwards.
import { boundedInt } from './contract.ts';
import type { Price } from './contract.ts';

export type BudgetLimits = Readonly<{ principalDailyMicros: number; dailyMicros: number; monthlyMicros: number }>;

// A production ledger must make reserve atomic across every running instance.
export type BudgetLedger = {
  // Returns a reservation ID, or null if any limit would be passed.
  reserve: (entry: { principal: string; micros: number; at: number }) => Promise<string | null>;
  // Replaces the reservation with the actual cost. A reservation never settled stays charged in full.
  settle: (id: string, actualMicros: number) => Promise<void>;
};

export function costMicros(price: Price, inputTokens: number, outputTokens: number): number {
  const cost = Math.ceil((inputTokens * price.inputMicrosPerMillion + outputTokens * price.outputMicrosPerMillion) / 1_000_000);
  if (!Number.isSafeInteger(cost) || cost < 0) throw Error('INVALID_COST');
  return cost;
}

export function createMemoryLedger(limits: BudgetLimits): BudgetLedger & { totals: (at: number) => { day: number; month: number } } {
  for (const limit of [limits.principalDailyMicros, limits.dailyMicros, limits.monthlyMicros]) boundedInt(limit, 0, 1_000_000_000_000);
  let month = '', next = 0;
  let entries = new Map<string, { principal: string; day: string; micros: number; settled: boolean }>();
  const sum = (match: (e: { principal: string; day: string }) => boolean) => [...entries.values()].reduce((total, e) => match(e) ? total + e.micros : total, 0);
  const periods = (at: number) => { const iso = new Date(at).toISOString(); return { day: iso.slice(0, 10), month: iso.slice(0, 7) }; };
  return {
    async reserve({ principal, micros, at }) {
      boundedInt(micros, 0, 1_000_000_000_000);
      const now = periods(at);
      // UTC months only move forward, so a clock that jumps back cannot reset spending.
      if (now.month > month) { month = now.month; entries = new Map(); }
      else if (now.month < month) return null;
      if (sum(() => true) + micros > limits.monthlyMicros || sum(e => e.day === now.day) + micros > limits.dailyMicros
        || sum(e => e.day === now.day && e.principal === principal) + micros > limits.principalDailyMicros) return null;
      const id = 'reservation-' + (++next);
      entries.set(id, { principal, day: now.day, micros, settled: false });
      return id;
    },
    async settle(id, actualMicros) {
      boundedInt(actualMicros, 0, 1_000_000_000_000);
      const entry = entries.get(id);
      // A reservation from an earlier month is already closed. A second settlement is ignored.
      if (entry && !entry.settled) { entry.micros = actualMicros; entry.settled = true; }
    },
    totals(at) { const now = periods(at); return { day: sum(e => e.day === now.day), month: now.month === month ? sum(() => true) : 0 }; }
  };
}
