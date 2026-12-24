// Shows AI spending, stops all AI calls and clears a stop, for one limits file. Contacts nothing.
//   node scripts/ai-limits.mjs status <file>
//   node scripts/ai-limits.mjs stop <file>
//   node scripts/ai-limits.mjs reconcile <file> <call> <dollars> "<where the cost was found>"
//   node scripts/ai-limits.mjs clear <file> <number> <REASON,REASON> "<what was found and fixed>" [--accept-unknown-costs <calls>]
import { openOperatorLimits } from '../server/ai/sqlite-limits.ts';

const usage = 'Usage: ai-limits.mjs status <file> | stop <file> | reconcile <file> <call> <dollars> "<where the cost was found>" | clear <file> <number> <REASON,REASON> "<what was found and fixed>" [--accept-unknown-costs <calls>]';
const messages = {
  LIMITS_FILE_NOT_FOUND: 'There is no limits file at this path. Nothing was created or stopped.',
  UNSUPPORTED_LIMITS_FILE: 'This is not a limits file of the current version. Nothing was changed.',
  UNSAFE_LIMITS_FILE: 'The file or a folder above it can be changed by another account, or belongs to one. Nothing was changed.',
  UNSUPPORTED_PLATFORM: 'This system has no file owners to check. Nothing was changed.',
  NOT_STOPPED: 'AI calls are not stopped, so this cannot be done now. Nothing was changed.',
  NEWER_STOP: 'This is not the number of the newest stop. Run status, read every reason, and use the number it shows.',
  REASONS_DIFFER: 'Name every reason since the last clearing, separated by commas. Run status and check each one.',
  UNRESOLVED_CALLS: 'The cost of some calls is unknown. Run status, then reconcile each call with the provider\'s bill. To go on without that, add --accept-unknown-costs with the exact number of calls. They stay charged in full.',
  CALL_NOT_OPEN: 'This is not a call with an unknown cost. Nothing was changed.',
  INVALID_NOTE: 'Describe what was found and fixed in one line of 10 to 300 characters.'
};
const dollars = micros => '$' + (Math.floor(micros / 1_000_000)).toLocaleString('en-US') + '.' + String(micros % 1_000_000).padStart(6, '0');
const time = at => new Date(at).toISOString().slice(0, 19).replace('T', ' ') + ' UTC';

// Whole micro-dollars from text, so no rounding is possible.
const micros = text => { const m = /^(\d{1,6})(?:\.(\d{1,6}))?$/.exec(text); return m && Number(m[1]) * 1_000_000 + Number((m[2] ?? '').padEnd(6, '0')); };
const extra = e => e.kind === 'reconciled' ? ' (call ' + e.reservation + ' of ' + new Date(e.reserved_at).toISOString().slice(0, 10) + ', ' + dollars(e.micros) + ' instead of the ' + dollars(e.reserved) + ' estimate)'
  : e.kind === 'cleared' && e.calls > 0 ? ' (accepted ' + e.calls + ' calls with unknown cost, charged at ' + dollars(e.micros) + ')' : '';

function show(s) {
  return [
    s.stopped ? 'AI calls: STOPPED' : 'AI calls: not stopped by this file',
    ...s.causes.map(c => '  ' + c.reason + ': ' + c.times + ' time' + (c.times === 1 ? '' : 's') + ', first ' + time(c.first) + ', last ' + time(c.last)),
    'Today (' + s.day + ' UTC): ' + dollars(s.dayMicros) + ' charged, ' + s.dayCalls + ' calls permitted',
    'This month (' + s.month + '): ' + dollars(s.monthMicros) + ' charged',
    'Calls with unknown cost: ' + s.openCalls + ', charged at the full estimate of ' + dollars(s.openMicros) + (s.openCalls ? '. They may still be running.' : ''),
    ...s.oldestOpen.map(c => '  ' + c.call + '  ' + time(c.at) + '  ' + dollars(c.micros)),
    ...(s.openCalls > s.oldestOpen.length ? ['  and ' + (s.openCalls - s.oldestOpen.length) + ' newer ones'] : []),
    'These are LiftHarrier\'s own records. Compare them with the provider\'s bill.',
    ...(s.events.length ? ['', 'Newest events first:', ...s.events.map(e => '  ' + e.number + '  ' + time(e.at) + '  ' + e.kind + ': ' + e.detail + extra(e))] : []),
    ...(s.stopped ? ['', 'Find the cause of every reason above' + (s.openCalls ? ' and reconcile the unknown costs' : '') + ' before clearing stop ' + s.causes[0].newest + '.'] : [])
  ].join('\n');
}

const [command, path, ...rest] = process.argv.slice(2);
let limits;
try {
  const positive = text => /^[1-9]\d{0,14}$/.test(text ?? '');
  const accepting = rest.length === 5 && rest[3] === '--accept-unknown-costs' && positive(rest[4]);
  const valid = { status: rest.length === 0, stop: rest.length === 0, reconcile: rest.length === 3 && micros(rest[1]) !== null, clear: positive(rest[0]) && (rest.length === 3 || accepting) };
  if (!path || !Object.hasOwn(valid, command) || !valid[command]) throw Error(usage);
  limits = openOperatorLimits(path);
  if (command === 'stop') { limits.stop(); console.log('Stopped. No new call will be permitted. Calls permitted earlier may still finish.\n'); }
  if (command === 'reconcile') { limits.reconcile(rest[0], micros(rest[1]), rest[2]); console.log('Recorded. AI calls are still stopped. This cost replaces the estimate, so a lower one frees budget after clearing. It must be the billed cost of this one call.\n'); }
  if (command === 'clear') {
    limits.clear(Number(rest[0]), rest[1].split(','), rest[2], accepting ? Number(rest[4]) : 0);
    console.log('Cleared. AI calls can be permitted again. A gateway that stopped itself stays stopped until it is restarted.\n');
  }
  console.log(show(limits.status(Date.now())));
} catch (error) {
  // Nothing may look like a successful stop when it was not one.
  console.error(error.message === usage ? usage : messages[error.message] ?? 'FAILED (' + error.message + '). Do not assume that anything was stopped or cleared. Run status.');
  process.exitCode = 1;
} finally { limits?.close(); }
