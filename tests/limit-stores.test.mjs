import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createMemoryLedger } from '../server/ai/budget.ts';
import { createGateway } from '../server/ai/gateway.ts';
import { createMockProvider } from '../server/ai/mock-providers.ts';
import { createMemoryQuota } from '../server/ai/quota.ts';
import { openSqliteLimits } from '../server/ai/sqlite-limits.ts';

const at = Date.UTC(2026, 11, 23, 12), day = 86_400_000;
const budget = { principalDailyMicros: 10, dailyMicros: 15, monthlyMicros: 25 }, quota = { userLimit: 2, globalLimit: 3, principalLimit: 2 };
const temp = await mkdtemp(join(tmpdir(), 'lift-limits-'));
const opened = [];
let files = 0;
const newPath = () => join(temp, 'limits-' + (++files) + '.db');
const open = (config = {}) => { const store = openSqliteLimits({ path: newPath(), budget, quota, ...config }); opened.push(store); return store; };
test.after(async () => { for (const s of opened) try { s.close(); } catch { /* closed by its test */ } await rm(temp, { recursive: true, force: true }); });

// Any future shared store should pass these same two tests.
const kinds = {
  memory: { ledger: () => createMemoryLedger(budget), quota: () => createMemoryQuota(quota) },
  sqlite: { ledger: () => open().ledger, quota: () => open().quota }
};
for (const [kind, make] of Object.entries(kinds)) {
  test(kind + ' ledger: every limit, settlement, UTC rollover and a clock that moves back', async () => {
    const ledger = make.ledger(), take = (principal, micros, when) => ledger.reserve({ principal, micros, at: when });
    assert.ok(await take('a', 10, at));
    assert.equal(await take('a', 1, at), null);
    assert.ok(await take('b', 5, at));
    assert.equal(await take('c', 1, at), null);
    const id = await take('a', 10, at + day);
    assert.equal(await take('b', 1, at + day), null);
    await ledger.settle(id, 2);
    await ledger.settle(id, 0);
    await ledger.settle('unknown', 0);
    assert.deepEqual(ledger.totals(at + day), { day: 2, month: 17 });
    const january = Date.UTC(2027, 0, 1);
    const next = await take('a', 10, january);
    assert.ok(next && next !== id);
    await ledger.settle(id, 9);
    assert.equal(ledger.totals(january).month, 10);
    assert.equal(await take('b', 1, at), null);
    await assert.rejects(take('a', 1, Number.NaN));
    await assert.rejects(take('a', -1, january));
    await assert.rejects(ledger.settle(next, 0.5));
  });

  test(kind + ' quota: no 60-second span exceeds a limit', async () => {
    const store = make.quota();
    for (const [principal, when, expected] of [['a', 59_000, true], ['a', 59_500, true], ['a', 61_000, false], ['b', 61_000, true], ['b', 61_000, false], ['c', 119_100, false], ['a', 119_100, true], ['a', 0, false]]) {
      assert.equal(await store.take(principal, when), expected, principal + ' at ' + when);
    }
    await assert.rejects(store.take('a', Number.NaN));
  });
}

const child = (path, body) => spawn(process.execPath, ['--no-warnings', '--input-type=module', '-e',
  `import { openSqliteLimits } from ${JSON.stringify(new URL('../server/ai/sqlite-limits.ts', import.meta.url).href)};
   const store = openSqliteLimits({ path: ${JSON.stringify(path)}, budget: { principalDailyMicros: 1000, dailyMicros: 20, monthlyMicros: 1000 }, quota: { userLimit: 100, globalLimit: 12, principalLimit: 100 } });
   ${body}`], { stdio: ['ignore', 'pipe', 'inherit'] });
const output = async process => { let text = ''; process.stdout.on('data', c => { text += c; }); await once(process, 'close'); return text; };

test('four processes together cannot pass the shared budget or request limit', async () => {
  const path = newPath();
  open({ path });
  const results = await Promise.all([1, 2, 3, 4].map(n => output(child(path, `
    // A busy file refuses a request, which is safe. Try again so that a slow machine still gets an exact count.
    const settle = async work => { for (let i = 0; i < 50; i++) { try { return await work(); } catch { await new Promise(r => setTimeout(r, 20)); } } throw Error('still busy'); };
    let paid = 0, taken = 0;
    for (let i = 0; i < 15; i++) {
      if (await settle(() => store.ledger.reserve({ principal: 'p${n}', micros: 1, at: ${at} }))) paid++;
      if (await settle(() => store.quota.take('p${n}', ${at}))) taken++;
    }
    console.log(JSON.stringify({ paid, taken }));`))));
  const sum = key => results.map(r => JSON.parse(r)[key]).reduce((a, b) => a + b, 0);
  assert.equal(sum('paid'), 20);
  assert.equal(sum('taken'), 12);
});

test('a reservation survives a killed process and stays charged in full', async () => {
  const path = newPath();
  const process = child(path, `await store.ledger.reserve({ principal: 'a', micros: 7, at: ${at} }); console.log('reserved'); setInterval(() => {}, 1000);`);
  await once(process.stdout, 'data');
  process.kill('SIGKILL');
  await once(process, 'close');
  assert.deepEqual(open({ path }).ledger.totals(at), { day: 7, month: 7 });
});

test('an automatic stop holds after a restart and for another gateway', async () => {
  const path = newPath(), large = { principalDailyMicros: 1_000_000, dailyMicros: 1_000_000, monthlyMicros: 1_000_000 };
  const brief = { context: 'saas', goal: 'lead', friction: 'trust', evidence: 'none' };
  let calls = 0;
  const gateway = (store, usage) => createGateway({ provider: createMockProvider(() => { calls++; return usage ? { usage } : {}; }), ledger: store.ledger, stop: store.stop, isEnabled: () => true, now: () => at });
  const run = g => g(brief, new AbortController().signal, 'a');
  const first = open({ path, budget: large }), other = open({ path, budget: large });
  await run(gateway(first, { inputTokens: 700, outputTokens: 1501 }));
  await assert.rejects(run(gateway(other)), { code: 'DISABLED' });
  first.close(); other.close();
  await assert.rejects(run(gateway(open({ path, budget: large }))), { code: 'DISABLED' });
  assert.equal(calls, 1);
});

test('an unreadable stop switch blocks calls, and an unwritable one still stops this gateway', async () => {
  const brief = { context: 'saas', goal: 'lead', friction: 'trust', evidence: 'none' }, large = { principalDailyMicros: 1_000_000, dailyMicros: 1_000_000, monthlyMicros: 1_000_000 };
  let calls = 0;
  const make = stop => createGateway({ provider: createMockProvider(() => { calls++; return { usage: { inputTokens: 700, outputTokens: 1501 } }; }), ledger: createMemoryLedger(large), stop, isEnabled: () => true, now: () => at });
  const run = g => g(brief, new AbortController().signal, 'a');
  await assert.rejects(run(make({ isTripped: () => { throw Error('disk'); }, trip() {} })), { code: 'DISABLED' });
  assert.equal(calls, 0);
  const g = make({ isTripped: () => false, trip() { throw Error('disk'); } });
  await run(g);
  await assert.rejects(run(g), { code: 'DISABLED' });
  assert.equal(calls, 1);
});

test('a locked file refuses instead of allowing, and the file is private to its owner', async () => {
  const path = newPath(), store = open({ path }), blocker = new DatabaseSync(path);
  blocker.exec('BEGIN IMMEDIATE');
  await assert.rejects(store.ledger.reserve({ principal: 'a', micros: 1, at }));
  await assert.rejects(store.quota.take('a', at));
  blocker.exec('ROLLBACK');
  blocker.close();
  assert.ok(await store.ledger.reserve({ principal: 'a', micros: 1, at }));
  if (process.platform !== 'win32') assert.equal((await stat(path)).mode & 0o077, 0);
});
