// Shows AI spending, stops all AI calls and clears a stop, for one limits file. Contacts nothing.
//   node scripts/ai-limits.mjs status <file>
//   node scripts/ai-limits.mjs stop <file>
//   node scripts/ai-limits.mjs clear <file> <number> "<what was found and fixed>"
import { openOperatorLimits } from '../server/ai/sqlite-limits.ts';

const usage = 'Usage: ai-limits.mjs status <file> | stop <file> | clear <file> <number> "<what was found and fixed>"';
const messages = {
  LIMITS_FILE_NOT_FOUND: 'There is no limits file at this path. Nothing was created or stopped.',
  UNSUPPORTED_LIMITS_FILE: 'This is not a limits file of the current version. Nothing was changed.',
  UNSAFE_LIMITS_FILE: 'The file or a folder above it can be changed by another account, or belongs to one. Nothing was changed.',
  UNSUPPORTED_PLATFORM: 'This system has no file owners to check. Nothing was changed.',
  NOT_STOPPED: 'AI calls are not stopped, so there is nothing to clear.',
  NEWER_STOP: 'This is not the number of the newest stop. Run status, read every reason, and use the number it shows.',
  INVALID_NOTE: 'Describe what was found and fixed in one line of 10 to 300 characters.'
};
const dollars = micros => '$' + (Math.floor(micros / 1_000_000)).toLocaleString('en-US') + '.' + String(micros % 1_000_000).padStart(6, '0');
const time = at => new Date(at).toISOString().slice(0, 19).replace('T', ' ') + ' UTC';

function show(s) {
  const open = s.stopped ? s.events[0] : null;
  return [
    s.stopped ? 'AI calls: STOPPED' : 'AI calls: not stopped by this file',
    'Today (' + s.day + ' UTC): ' + dollars(s.dayMicros) + ' charged, ' + s.dayCalls + ' calls permitted',
    'This month (' + s.month + '): ' + dollars(s.monthMicros) + ' charged',
    'Calls without a recorded cost: ' + s.openCalls + ', charged at the full estimate of ' + dollars(s.openMicros) + '. They may still be running.',
    'These are LiftHarrier\'s own records. Compare them with the provider\'s bill.',
    ...(s.events.length ? ['', 'Newest events first:', ...s.events.map(e => '  ' + e.number + '  ' + time(e.at) + '  ' + e.kind + ': ' + e.detail)] : []),
    ...(open ? ['', 'After finding the cause: node scripts/ai-limits.mjs clear <file> ' + open.number + ' "<what was found and fixed>"'] : [])
  ].join('\n');
}

const [command, path, ...rest] = process.argv.slice(2);
let limits;
try {
  const clearing = command === 'clear' && rest.length === 2 && /^[1-9]\d{0,14}$/.test(rest[0]);
  if (!path || !(clearing || ['status', 'stop'].includes(command) && rest.length === 0)) throw Error(usage);
  limits = openOperatorLimits(path);
  if (command === 'stop') { limits.stop(); console.log('Stopped. No new call will be permitted. Calls permitted earlier may still finish.\n'); }
  if (clearing) { limits.clear(Number(rest[0]), rest[1]); console.log('Cleared. AI calls can be permitted again.\n'); }
  console.log(show(limits.status(Date.now())));
} catch (error) {
  // Nothing may look like a successful stop when it was not one.
  console.error(error.message === usage ? usage : messages[error.message] ?? 'FAILED (' + error.message + '). Do not assume that anything was stopped or cleared. Run status.');
  process.exitCode = 1;
} finally { limits?.close(); }
