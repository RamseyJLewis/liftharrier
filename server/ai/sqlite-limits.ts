// Budget, quota and automatic stop in one SQLite file. They survive a restart and are shared by
// every process on the same machine. Several machines need a different store behind the same
// interfaces. Uses Node's built-in SQLite, which is still marked experimental in some versions.
import { randomUUID } from 'node:crypto';
import { closeSync, constants, lstatSync, openSync, realpathSync } from 'node:fs';
import type { Stats } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { KEPT_MONTHS, MAX_MICROS, periodsOf } from './budget.ts';
import type { BudgetLedger, BudgetLimits } from './budget.ts';
import { boundedInt } from './contract.ts';
import type { QuotaStore } from './quota.ts';
import type { StopReason, StopSwitch } from './stop.ts';

const WINDOW_MS = 60_000, SCHEMA_VERSION = 5;

export type SqliteLimitsConfig = Readonly<{ path: string; budget: BudgetLimits; quota: { userLimit: number; globalLimit: number; principalLimit: number } }>;

const unsafe = () => Error('UNSAFE_LIMITS_FILE');
const statOrNull = (path: string): Stats | null => lstatSync(path, { throwIfNoEntry: false }) ?? null;

// Someone who can change this file can lift every limit, so it must belong to this account alone.
// An unsafe file is refused, not repaired: its contents may already have been changed.
function securePath(requested: string, create: boolean) {
  const user = process.getuid?.();
  if (user === undefined) throw Error('UNSUPPORTED_PLATFORM');
  const folder = realpathSync(dirname(resolve(requested))), path = join(folder, basename(resolve(requested)));
  // Nobody else may be able to replace the folder or any folder above it. Shared folders such as /tmp
  // are acceptable higher up when they are sticky, because others cannot rename entries there.
  for (let at = folder; ; at = dirname(at)) {
    const s = lstatSync(at), open = (s.mode & 0o022) !== 0, sticky = (s.mode & 0o1000) !== 0;
    if (!s.isDirectory() || (at === folder ? s.uid !== user || open : (s.uid !== user && s.uid !== 0) || (open && !sticky))) throw unsafe();
    if (at === dirname(at)) break;
  }
  const check = (file: string) => {
    const s = statOrNull(file);
    if (s && (!s.isFile() || s.uid !== user || (s.mode & 0o077) !== 0 || s.nlink !== 1)) throw unsafe();
    return s;
  };
  // SQLite gives its side files the mode of the main file. One left by somebody else would be trusted.
  const checkAll = () => { for (const suffix of ['-wal', '-shm', '-journal']) check(path + suffix); return check(path); };
  if (!checkAll()) {
    if (!create) throw Error('LIMITS_FILE_NOT_FOUND');
    // Exclusive creation never follows a link. An existing file is inspected without opening it here:
    // closing a second handle would drop the locks of another connection in this process.
    try { closeSync(openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600)); }
    catch (error) { if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error; }
  }
  const before = checkAll();
  if (!before) throw unsafe();
  return { path, verify: () => { const after = checkAll(); if (!after || after.ino !== before.ino || after.dev !== before.dev) throw unsafe(); } };
}

// Opens and checks the file, and creates it only if asked. Shared by the gateway's limits and the operator.
function openFile(path: string, create: boolean) {
  const file = securePath(path, create), db = new DatabaseSync(file.path);

  // IMMEDIATE takes the write lock before reading, so two processes cannot both see free budget.
  function transaction<T>(work: () => T): T {
    db.exec('BEGIN IMMEDIATE');
    try { const result = work(); db.exec('COMMIT'); return result; }
    catch (error) { try { db.exec('ROLLBACK'); } catch { /* SQLite already rolled back */ } throw error; }
  }
  const number = (sql: string, ...values: (string | number)[]) => Number(db.prepare(sql).get(...values)?.value ?? 0);

  try {
    // Starting serves no request yet, so it may wait longer for a process that is creating the file.
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL;');
    const readVersion = () => Number(db.prepare('PRAGMA user_version').get()?.user_version);
    // Refuse a file of another version before the next line, which would change it.
    const found = readVersion();
    if (found !== SCHEMA_VERSION && (found !== 0 || !create)) throw Error('UNSUPPORTED_LIMITS_FILE');
    if (db.prepare('PRAGMA journal_mode = WAL').get()?.journal_mode !== 'wal') throw Error('UNSUPPORTED_LIMITS_FILE');
    // An existing file needs no write lock, so a process can start while others are busy.
    if (readVersion() !== SCHEMA_VERSION) transaction(() => {
      const version = readVersion(); // Again, because another process may have created it meanwhile.
      if (version === SCHEMA_VERSION) return;
      // Never adopt a file with other contents, including one from an earlier layout.
      if (version !== 0 || number('SELECT COUNT(*) AS value FROM sqlite_schema') !== 0) throw Error('UNSUPPORTED_LIMITS_FILE');
      // The trigger keeps each reservation as evidence: its period and amount never change, a call is
      // permitted at most once, and an actual cost is written once.
      db.exec(`
        CREATE TABLE reservation (id TEXT PRIMARY KEY, reserved_at INTEGER NOT NULL, month TEXT NOT NULL, day TEXT NOT NULL, principal TEXT NOT NULL,
          reserved INTEGER NOT NULL CHECK (reserved >= 0), permitted INTEGER NOT NULL DEFAULT 0 CHECK (permitted IN (0, 1)), actual INTEGER CHECK (actual >= 0)) STRICT;
        CREATE INDEX reservation_period ON reservation (month, day);
        CREATE TRIGGER reservation_fixed BEFORE UPDATE ON reservation
          WHEN OLD.actual IS NOT NULL OR NEW.permitted < OLD.permitted OR NEW.id IS NOT OLD.id OR NEW.reserved_at IS NOT OLD.reserved_at OR NEW.month IS NOT OLD.month
            OR NEW.day IS NOT OLD.day OR NEW.principal IS NOT OLD.principal OR NEW.reserved IS NOT OLD.reserved
          BEGIN SELECT RAISE(ABORT, 'RESERVATION_FIXED'); END;
        CREATE TRIGGER reservation_unresolved BEFORE DELETE ON reservation WHEN OLD.permitted = 1 AND OLD.actual IS NULL
          BEGIN SELECT RAISE(ABORT, 'RESERVATION_UNRESOLVED'); END;
        CREATE TABLE request (at INTEGER NOT NULL, principal TEXT NOT NULL) STRICT;
        CREATE TABLE clock (name TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
        CREATE TABLE stop_event (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('stopped', 'cleared', 'reconciled')),
          detail TEXT NOT NULL, calls INTEGER, micros INTEGER, reservation TEXT, reserved INTEGER, reserved_at INTEGER) STRICT;
        CREATE TRIGGER stop_event_kept BEFORE DELETE ON stop_event BEGIN SELECT RAISE(ABORT, 'STOP_EVENT_FIXED'); END;
        CREATE TRIGGER stop_event_fixed BEFORE UPDATE ON stop_event BEGIN SELECT RAISE(ABORT, 'STOP_EVENT_FIXED'); END;
        PRAGMA user_version = ${SCHEMA_VERSION};`);
    });
    file.verify();
    // From here a wait blocks requests, so it is short. A timeout refuses the request.
    db.exec('PRAGMA busy_timeout = 250;');
  } catch (error) { db.close(); throw error; }

  // Reconciling a cost never starts or ends a stop.
  const lastEvent = () => db.prepare("SELECT id, kind FROM stop_event WHERE kind <> 'reconciled' ORDER BY id DESC LIMIT 1").get();
  const isTripped = () => { const last = lastEvent(); return last !== undefined && last.kind !== 'cleared'; };
  // Every stop is a new event with a new number, also for a reason that is already recorded. Somebody
  // who read an earlier number can therefore never clear a later stop. Gateways stop asking for calls
  // once stopped, so only calls already in progress can add events.
  const trip = (reason: StopReason) => { db.prepare("INSERT INTO stop_event (at, kind, detail) VALUES (?, 'stopped', ?)").run(Date.now(), reason); };
  return { db, transaction, number, lastEvent, isTripped, trip };
}

const charged = 'SELECT COALESCE(SUM(COALESCE(actual, reserved)), 0) AS value FROM reservation WHERE ';

// Permitted without a recorded cost: still running, or lost. Charged at the full estimate.
const unresolved = 'permitted = 1 AND actual IS NULL';

export type StopEvent = Readonly<{ number: number; at: number; kind: string; detail: string; calls: number | null; micros: number | null; reservation: string | null; reserved: number | null; reserved_at: number | null }>;

const checkNote = (note: string) => {
  if (typeof note !== 'string' || note !== note.trim() || note.length < 10 || note.length > 300 || /[\p{C}\p{Zl}\p{Zp}]/u.test(note)) throw Error('INVALID_NOTE');
};

// For a person at the server, never for the gateway: it is the only way to clear a stop. It opens an
// existing file, cannot reserve or permit anything, and shows no caller IDs.
export function openOperatorLimits(path: string) {
  const { db, transaction, number, lastEvent, isTripped, trip } = openFile(path, false);
  db.exec('PRAGMA busy_timeout = 5000;'); // A person can wait, and a stop matters more than speed.
  // Every reason since the last clearing, however many events there are.
  const causes = () => db.prepare(`SELECT detail AS reason, COUNT(*) AS times, MIN(at) AS first, MAX(at) AS last, MAX(id) AS newest FROM stop_event
    WHERE kind = 'stopped' AND id > (SELECT COALESCE(MAX(id), 0) FROM stop_event WHERE kind = 'cleared') GROUP BY detail ORDER BY newest DESC`).all()
    .map(c => ({ reason: String(c.reason), times: Number(c.times), first: Number(c.first), last: Number(c.last), newest: Number(c.newest) }));
  const openCalls = () => number(`SELECT COUNT(*) AS value FROM reservation WHERE ${unresolved}`);
  const openMicros = () => number(charged + unresolved);
  const requireStopped = () => { if (!isTripped()) throw Error('NOT_STOPPED'); };
  return {
    status(at: number) {
      const now = periodsOf(at);
      // One read transaction, so all figures describe the same moment.
      db.exec('BEGIN');
      try {
        return {
          stopped: isTripped(), causes: causes(), day: now.day, month: now.month,
          dayMicros: number(charged + 'month = ? AND day = ?', now.month, now.day), monthMicros: number(charged + 'month = ?', now.month),
          dayCalls: number('SELECT COUNT(*) AS value FROM reservation WHERE month = ? AND day = ? AND permitted = 1', now.month, now.day),
          openCalls: openCalls(), openMicros: openMicros(),
          oldestOpen: db.prepare(`SELECT id, reserved_at, reserved FROM reservation WHERE ${unresolved} ORDER BY reserved_at, id LIMIT 20`).all()
            .map(r => ({ call: String(r.id), at: Number(r.reserved_at), micros: Number(r.reserved) })),
          events: db.prepare('SELECT id AS number, at, kind, detail, calls, micros, reservation, reserved, reserved_at FROM stop_event ORDER BY id DESC LIMIT 20').all() as unknown as StopEvent[]
        };
      } finally { db.exec('COMMIT'); }
    },
    stop: () => trip('OPERATOR'),
    // Records the cost of one lost call from the provider's bill. Only while stopped, so that it cannot
    // free budget for running gateways. The cost is the person's word, and a lower one frees budget after
    // clearing, so the event keeps the estimate it replaced. A different cost that still arrives later stops them again.
    reconcile(call: string, micros: number, note: string) {
      boundedInt(micros, 0, MAX_MICROS); checkNote(note);
      transaction(() => {
        requireStopped();
        if (Number(db.prepare(`UPDATE reservation SET actual = ? WHERE id = ? AND ${unresolved}`).run(micros, call).changes) !== 1) throw Error('CALL_NOT_OPEN');
        db.prepare("INSERT INTO stop_event (at, kind, detail, micros, reservation, reserved, reserved_at) SELECT ?, 'reconciled', ?, actual, id, reserved, reserved_at FROM reservation WHERE id = ?").run(Date.now(), note, call);
      });
    },
    // The person repeats the newest number and names every reason, because a number alone does not show
    // that they read all of them. Calls with an unknown cost block this, unless the person accepts
    // exactly that many. They stay charged in full and count against the budget as before.
    clear(newest: number, reasons: readonly string[], note: string, acceptUnresolved = 0) {
      boundedInt(acceptUnresolved, 0, Number.MAX_SAFE_INTEGER); checkNote(note);
      transaction(() => {
        requireStopped();
        if (lastEvent()?.id !== newest) throw Error('NEWER_STOP');
        if ([...reasons].sort().join() !== causes().map(c => c.reason).sort().join()) throw Error('REASONS_DIFFER');
        const calls = openCalls();
        if (calls !== acceptUnresolved) throw Error('UNRESOLVED_CALLS');
        db.prepare("INSERT INTO stop_event (at, kind, detail, calls, micros) VALUES (?, 'cleared', ?, ?, ?)").run(Date.now(), note, calls, openMicros());
      });
    },
    close: () => db.close()
  };
}

export function openSqliteLimits({ path, budget, quota }: SqliteLimitsConfig) {
  for (const limit of [budget.principalDailyMicros, budget.dailyMicros, budget.monthlyMicros]) boundedInt(limit, 0, MAX_MICROS);
  boundedInt(quota.userLimit, 1, 100); boundedInt(quota.globalLimit, 1, 1000); boundedInt(quota.principalLimit, 1, 1000);
  const { db, transaction, number, isTripped, trip } = openFile(path, true);
  const readClock = (name: string) => { const value = db.prepare('SELECT value FROM clock WHERE name = ?').get(name)?.value; return typeof value === 'string' ? value : null; };
  const writeClock = (name: string, value: string) => db.prepare('INSERT INTO clock (name, value) VALUES (?, ?) ON CONFLICT (name) DO UPDATE SET value = excluded.value').run(name, value);

  const ledger: BudgetLedger & { totals: (at: number) => { day: number; month: number } } = {
    async reserve({ principal, micros, at }) {
      boundedInt(micros, 0, MAX_MICROS);
      const now = periodsOf(at);
      return transaction(() => {
        const latest = readClock('day');
        // UTC days only move forward, so a clock that jumps back cannot reopen an earlier budget.
        if (latest !== null && now.day < latest) return null;
        if (latest !== now.day) {
          writeClock('day', now.day);
          // A call with an unknown cost is kept for as long as it takes to settle or reconcile it.
          db.prepare(`DELETE FROM reservation WHERE NOT (${unresolved}) AND month NOT IN (SELECT month FROM (SELECT month FROM reservation UNION SELECT ?) ORDER BY month DESC LIMIT ?)`).run(now.month, KEPT_MONTHS);
        }
        if (number(charged + 'month = ?', now.month) + micros > budget.monthlyMicros
          || number(charged + 'month = ? AND day = ?', now.month, now.day) + micros > budget.dailyMicros
          || number(charged + 'month = ? AND day = ? AND principal = ?', now.month, now.day, principal) + micros > budget.principalDailyMicros) return null;
        const id = randomUUID();
        db.prepare('INSERT INTO reservation (id, reserved_at, month, day, principal, reserved) VALUES (?, ?, ?, ?, ?, ?)').run(id, Math.floor(at), now.month, now.day, principal, micros);
        return id;
      });
    },
    async settle(id, actualMicros) {
      boundedInt(actualMicros, 0, MAX_MICROS);
      transaction(() => {
        const row = db.prepare('SELECT actual FROM reservation WHERE id = ?').get(id);
        if (!row) throw Error('RESERVATION_UNKNOWN');
        if (row.actual === null) db.prepare('UPDATE reservation SET actual = ? WHERE id = ?').run(actualMicros, id);
        else if (row.actual !== actualMicros) throw Error('RESERVATION_SETTLED');
      });
    },
    totals(at) {
      const now = periodsOf(at);
      return { day: number(charged + 'month = ? AND day = ?', now.month, now.day), month: number(charged + 'month = ?', now.month) };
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

  // There is deliberately no function here that clears the stop. See openOperatorLimits.
  const stop: StopSwitch = {
    isTripped,
    // Permit and trip both need the write lock, so SQLite puts them in one order for all processes.
    permit: reservation => transaction(() => {
      if (isTripped()) return false;
      if (Number(db.prepare('UPDATE reservation SET permitted = 1 WHERE id = ? AND permitted = 0 AND actual IS NULL').run(reservation).changes) !== 1) throw Error('RESERVATION_NOT_OPEN');
      return true;
    }),
    trip
  };

  return { ledger, quota: requests, stop, close: () => db.close() };
}
