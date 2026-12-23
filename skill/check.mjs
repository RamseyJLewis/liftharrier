// Checks one proposal file and prints a Markdown draft. Reads only that file. No network or writes.
import { readFile, stat } from 'node:fs/promises';
import { PROPOSAL_LIMITS, assembleProposals, describeEvidence, describeFriction, measurementContract, validateBrief } from './lib/core.mjs';
import { nearDuplicate, textProblems } from './lib/text-policy.mjs';

const MAX_FILE_BYTES = 32_768;
const fail = lines => { console.error(['Not accepted:', ...lines.map(l => '- ' + l)].join('\n')); process.exitCode = 1; };
const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const sameKeys = (value, keys) => Object.keys(value).sort().join() === [...keys].sort().join();

function explain(proposals) {
  const keys = [...Object.keys(PROPOSAL_LIMITS), 'effort'], problems = [];
  if (!Array.isArray(proposals) || proposals.length !== 3) return ['proposals must be a list of exactly three items'];
  proposals.forEach((p, i) => {
    const at = 'proposal ' + (i + 1) + ': ';
    if (!isRecord(p) || !sameKeys(p, keys)) { problems.push(at + 'needs exactly these fields: ' + keys.join(', ')); return; }
    for (const [key, max] of Object.entries(PROPOSAL_LIMITS)) for (const code of textProblems(p[key], max)) problems.push(at + key + ' ' + code + (code === 'INVALID_TEXT' ? ' (1 to ' + max + ' characters, no outer spaces)' : ''));
    if (!['low', 'medium', 'high'].includes(p.effort)) problems.push(at + 'effort must be low, medium or high');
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
    ...ideas.flatMap(i => [
      '## ' + i.priority.order + '. ' + escape(i.title), '', escape(i.hypothesis), '',
      '- Metrics: ' + i.primaryMetric + ' (primary), ' + i.secondaryMetric + ' (diagnostic)',
      '- Estimated effort: ' + i.effort, '- Confirm first: ' + escape(i.experiment.prerequisite),
      '- Guardrail: ' + escape(i.experiment.guardrail), '- Next step: ' + i.experiment.nextStep, ''
    ]),
    ideas[0].priority.basis, '',
    '## Measurement plan (proposed, unverified)', '',
    ...['numerator', 'denominator', 'comparability', 'exposure', 'window', 'guardrails', 'qa', 'contextCheck', 'decision', 'multiplicity'].map(k => '- ' + m[k]), '',
    ideas[0].limitations
  ].join('\n');
}

try {
  const [file, ...extra] = process.argv.slice(2);
  if (!file || extra.length) fail(['usage: node scripts/check.mjs <file>']);
  else if ((await stat(file)).size > MAX_FILE_BYTES) fail(['the file is larger than ' + MAX_FILE_BYTES + ' bytes']);
  else {
    let input, brief;
    try { input = JSON.parse(await readFile(file, 'utf8')); } catch { /* reported below */ }
    if (!isRecord(input) || !sameKeys(input, ['brief', 'proposals'])) fail(['the file must be JSON with only brief and proposals']);
    else {
      try { brief = validateBrief(input.brief); } catch { /* reported below */ }
      const problems = [...(brief ? [] : ['brief must use only the fields and values listed in SKILL.md']), ...explain(input.proposals)];
      if (problems.length) fail(problems);
      else console.log(render(brief, assembleProposals(input.proposals, brief)));
    }
  }
} catch { fail(['the file could not be read or checked']); }
