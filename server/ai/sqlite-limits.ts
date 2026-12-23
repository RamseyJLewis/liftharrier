// Budget, quota and automatic stop in one SQLite file. They survive a restart and are shared by
// every process on the same machine. Several machines need a different store behind the same
// interfaces. Uses Node's built-in SQLite, which is still marked experimental in some versions.
import { randomUUID } from 'node:crypto';
import { closeSync, openSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import type { BudgetLedger, BudgetLimits } from './budget.ts';
import { boundedInt } from './contract.ts';
import type { QuotaStore } from './quota.ts';
import type { StopSwitch } from './stop.ts';

const MAX_MICROS = 1_000_000_000_000, WINDOW_MS = 60_000;

export type SqliteLimitsConfig = Readonly<{ path: string; budget: BudgetLimits; quota: { userLimit: number; globalLimit: number; principalLimit: number } }>;

export function openSqliteLimits({ path, budget, quota }: SqliteLimitsConfig) {
  for (const limit of [budget.principalDailyMicros, budget.dailyMicros, budget.monthlyMicros]) boundedInt(limit, 0, MAX_MICROS);
  boundedInt(quota.userLimit, 1, 100); boundedInt(quota.globalLimit, 1, 1000); boundedInt(quota.principalLimit, 1, 1000);
  // Create the file as readable by its owner only, before SQLite opens it.
  closeSync(openSync(path, 'a', 0o600));
  const db = new DatabaseSync(path);
  // Waiting for another process blocks this one, so the wait is short. A timeout refuses the request.
  db.exec('PRAGMA busy_timeout = 250; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS reservation (id TEXT PRIMARY KEY, month TEXT NOT NULL, day TEXT NOT NULL, principal TEXT NOT NULL,
      micros INTEGER NOT NULL CHECK (micros >= 0), settled INTEGER NOT NULL DEFAULT 0 CHECK (settled IN (0, 1))) STRICT;
    CREATE TABLE IF NOT EXISTS request (at INTEGER NOT NULL, principal TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS clock (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS stop (id INTEGER PRIMARY KEY CHECK (id = 1), reason TEXT NOT NULL) STRICT;`);

  // IMMEDIATE takes the write lock before reading, so two processes cannot both see free budget.
  function transaction<T>(work: () => T): T {
    db.exec('BEGIN IMMEDIATE');
    try { const result = work(); db.exec('COMMIT'); return result; }
    catch (error) { try { db.exec('ROLLBACK'); } catch { /* SQLite already rolled back */ } throw error; }
  }
  const number = (sql: string, ...values: (string | number)[]) => Number(db.prepare(sql).get(...values)?.value ?? 0);
  const readClock = (name: string) => { const value = db.prepare('SELECT value FROM clock WHERE name = ?').get(name)?.value; return typeof value === 'string' ? value : null; };
  const writeClock = (name: string, value: string) => db.prepare('INSERT INTO clock (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value').run(name, value);
  const periods = (at: number) => { const iso = new Date(at).toISOString(); return { day: iso.slice(0, 10), month: iso.slice(0, 7) }; };

  const ledger: BudgetLedger & { totals: (at: number) => { day: number; month: number } } = {
    async reserve({ principal, micros, at }) {
      boundedInt(micros, 0, MAX_MICROS);
      const now = periods(at);
      return transaction(() => {
        const month = readClock('month');
        // UTC months only move forward, so a clock that jumps back cannot reset spending.
        if (month !== null && now.month < month) return null;
        if (month !== now.month) { db.prepare('DELETE FROM reservation').run(); writeClock('month', now.month); }
        const total = 'SELECT COALESCE(SUM(micros), 0) AS value FROM reservation';
        if (number(total) + micros > budget.monthlyMicros
          || number(total + ' WHERE day = ?', now.day) + micros > budget.dailyMicros
          || number(total + ' WHERE day = ? AND principal = ?', now.day, principal) + micros > budget.principalDailyMicros) return null;
        const id = randomUUID();
        db.prepare('INSERT INTO reservation (id, month, day, principal, micros) VALUES (?, ?, ?, ?, ?)').run(id, now.month, now.day, principal, micros);
        return id;
      });
    },
    async settle(id, actualMicros) {
      boundedInt(actualMicros, 0, MAX_MICROS);
      // A reservation from an earlier month is already closed. A second settlement is ignored.
      db.prepare('UPDATE reservation SET micros = ?, settled = 1 WHERE id = ? AND settled = 0').run(actualMicros, id);
    },
    totals(at) {
      const now = periods(at), total = 'SELECT COALESCE(SUM(micros), 0) AS value FROM reservation WHERE ';
      return { day: number(total + 'day = ?', now.day), month: number(total + 'month = ?', now.month) };
    }
  };

  const requests: QuotaStore = {
    async take(principal, at) {
      if (!Number.isFinite(at)) throw Error('INVALID_CLOCK');
      return transaction(() => {
        const latest = Math.max(Number(readClock('request') ?? Number.NEGATIVE_INFINITY), Math.floor(at));
        writeClock('request', String(latest));
        db.prepare('DELETE FROM request WHERE at <= ?').run(latest - WINDOW_MS);
        const own = number('SELECT COUNT(*) AS value FROM request WHERE principal = ?', principal);
        if (number('SELECT COUNT(*) AS value FROM request') >= quota.globalLimit || own >= quota.userLimit
          || (own === 0 && number('SELECT COUNT(DISTINCT principal) AS value FROM request') >= quota.principalLimit)) return false;
        db.prepare('INSERT INTO request (at, principal) VALUES (?, ?)').run(latest, principal);
        return true;
      });
    }
  };

  // There is deliberately no function here that clears the stop. A person does that after finding the cause.
  const stop: StopSwitch = {
    isTripped: () => number('SELECT COUNT(*) AS value FROM stop') > 0,
    trip(reason) { db.prepare('INSERT INTO stop (id, reason) VALUES (1, ?) ON CONFLICT (id) DO NOTHING').run(reason); }
  };

  return { ledger, quota: requests, stop, close: () => db.close() };
}
