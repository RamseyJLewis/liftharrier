// Checks one proposal file and prints a Markdown draft. Reads only that file. No network or writes.
import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import { DIRECTIONS, PROPOSAL_LIMITS, assembleProposals, describeEvidence, describeFriction, describeReasonCheck, measurementContract, signalRepeats, validateBrief } from './lib/core.mjs';
import { PERSON_CHECKS, nearDuplicate, textProblems } from './lib/text-policy.mjs';

const MAX_FILE_BYTES = 32_768;
const fail = lines => { console.error(['Not accepted:', ...lines.map(l => '- ' + l)].join('\n')); process.exitCode = 1; };
const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameKeys = (value, keys) => Object.keys(value).sort().join() === [...keys].sort().join();

// Checks and reads through one opened handle, so the file cannot be swapped or grow past the limit
// between the check and the read. Returns null for anything except a regular file.
async function readBounded(path) {
  const before = await lstat(path);
  if (!before.isFile()) return null;
  // Non-blocking, so a pipe swapped in after the first check cannot hang the open.
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0));
  try {
    const opened = await handle.stat();
    if (!opened.isFile() || opened.dev !== before.dev || opened.ino !== before.ino) return null;
    const bytes = Buffer.alloc(MAX_FILE_BYTES + 1);
    let used = 0;
    while (used < bytes.length) {
      const { bytesRead } = await handle.read(bytes, used, bytes.length - used, null);
      if (bytesRead === 0) break;
      used += bytesRead;
    }
    return bytes.subarray(0, used);
  } finally { await handle.close(); }
}

function explain(proposals) {
  const keys = [...Object.keys(PROPOSAL_LIMITS), 'reasonDirection', 'effort'], problems = [];
  if (!Array.isArray(proposals) || proposals.length !== 3) return ['proposals must be a list of exactly three items'];
  proposals.forEach((p, i) => {
    const at = 'proposal ' + (i + 1) + ': ';
    if (!isRecord(p) || !sameKeys(p, keys)) { problems.push(at + 'needs exactly these fields: ' + keys.join(', ')); return; }
    for (const [key, max] of Object.entries(PROPOSAL_LIMITS)) for (const code of textProblems(p[key], max)) problems.push(at + key + ' ' + code + (code === 'INVALID_TEXT' ? ' (1 to ' + max + ' characters, no outer spaces)' : ''));
    if (!['low', 'medium', 'high'].includes(p.effort)) problems.push(at + 'effort must be low, medium or high');
    if (!DIRECTIONS.includes(p.reasonDirection)) problems.push(at + 'reasonDirection must be rise or fall');
    if (typeof p.reasonSignal === 'string' && typeof p.guardrail === 'string' && signalRepeats(p)) problems.push(at + 'reasonSignal must differ from the guardrail and the metrics');
    if (typeof p.rationale === 'string' && !/\b(?:may|might|could)\b/.test(p.rationale)) problems.push(at + 'rationale must use may, might or could');
    if (typeof p.rationale === 'string' && /\d/.test(p.rationale)) problems.push(at + 'rationale must not contain numbers');
  });
  if (!problems.length) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) for (const key of ['title', 'variant']) {
    if (nearDuplicate(proposals[a][key], proposals[b][key])) problems.push('proposals ' + (a + 1) + ' and ' + (b + 1) + ' have nearly the same ' + key);
  }
  return problems;
}

const escape = s => String(s).replace(/[\\`*_{}[\]<>#|!]/g, '\\$&');
function render(brief, ideas) {
  const m = measurementContract(brief);
  return [
    '# Experiment hypotheses for review', '',
    'Status: UNREVIEWED. Written by an AI agent and checked for form and known bad wording only.', '',
    '- Suspected friction: ' + describeFriction(brief.friction),
    '- Evidence held by the author: ' + describeEvidence(brief.evidence) + ' (self-reported, not inspected)', '',
    '## Check each idea yourself first', '', 'The automatic check finds known bad wording and misses most other bad wording. Drop an idea unless all of these are true:', '',
    ...PERSON_CHECKS.map(c => '- [ ] ' + c), '',
    ...ideas.flatMap(i => [
      '## ' + i.priority.order + '. ' + escape(i.title), '', escape(i.hypothesis), '',
      '- Metrics: ' + i.primaryMetric + ' (primary), ' + i.secondaryMetric + ' (diagnostic)',
      '- Estimated effort: ' + i.effort, '- Confirm first: ' + escape(i.experiment.prerequisite),
      '- Check the reason: ' + escape(describeReasonCheck(i.experiment.reasonCheck)) + '. Proposed and not verified.',
      ...(i.scopeCheck.limit ? ['- Not checked: whether this stays within “' + i.scopeCheck.limit + '”. A person must decide.'] : []),
      '- Guardrail: ' + escape(i.experiment.guardrail), '- Next step: ' + i.experiment.nextStep, ''
    ]),
    ideas[0].priority.basis, '',
    '## Measurement plan (proposed, unverified)', '',
    ...['numerator', 'denominator', 'comparability', 'exposure', 'window', 'guardrails', 'qa', 'contextCheck', 'decision', 'reasonCheck', 'multiplicity'].map(k => '- ' + m[k]), '',
    ideas[0].limitations
  ].join('\n');
}

async function main() {
  const [file, ...extra] = process.argv.slice(2);
  if (!file || extra.length) return fail(['usage: node scripts/check.mjs <file>']);
  const bytes = await readBounded(file);
  if (bytes === null) return fail(['the path must be a regular file, not a link, folder or device']);
  if (bytes.length > MAX_FILE_BYTES) return fail(['the file is larger than ' + MAX_FILE_BYTES + ' bytes']);
  let input, brief;
  try { input = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)); } catch { /* reported below */ }
  if (!isRecord(input) || !sameKeys(input, ['brief', 'proposals'])) return fail(['the file must be JSON with only brief and proposals']);
  try { brief = validateBrief(input.brief); } catch { /* reported below */ }
  const problems = [...(brief ? [] : ['brief must use only the fields and values listed in SKILL.md']), ...explain(input.proposals)];
  if (problems.length) return fail(problems);
  console.log(render(brief, assembleProposals(input.proposals, brief)));
}

try { await main(); } catch { fail(['the file could not be read or checked']); }
