// Request limits. Interface first, so a shared store can replace the in-memory one.
import { boundedInt } from './contract.ts';

export type QuotaStore = {
  // Counts the request and returns true, or returns false without counting it.
  take: (principal: string, at: number) => Promise<boolean>;
};

const WINDOW_MS = 60_000;

// Sliding window: no 60-second span can hold more than the limit, unlike a fixed window,
// which allows twice the limit across a boundary.
export function createMemoryQuota({ userLimit, globalLimit, principalLimit }: { userLimit: number; globalLimit: number; principalLimit: number }): QuotaStore {
  boundedInt(userLimit, 1, 100); boundedInt(globalLimit, 1, 1000); boundedInt(principalLimit, 1, 1000);
  const users = new Map<string, number[]>();
  let all: number[] = [], latest = Number.NEGATIVE_INFINITY;
  return {
    async take(principal, at) {
      if (!Number.isFinite(at)) throw Error('INVALID_CLOCK');
      latest = Math.max(latest, at);
      const recent = (times: number[]) => times.filter(t => t > latest - WINDOW_MS);
      all = recent(all);
      for (const [key, times] of users) { const kept = recent(times); if (kept.length) users.set(key, kept); else users.delete(key); }
      const own = users.get(principal) ?? [];
      if (all.length >= globalLimit || own.length >= userLimit || (own.length === 0 && users.size >= principalLimit)) return false;
      users.set(principal, [...own, latest]);
      all.push(latest);
      return true;
    }
  };
}
