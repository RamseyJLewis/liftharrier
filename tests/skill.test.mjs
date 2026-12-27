import test from 'node:test';
import assert from 'node:assert/strict';
import { PERSON_CHECKS } from '../demo/text-policy.mjs';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { CONTEXTS, EVIDENCE_LEVELS, FRICTIONS, GOALS, PROPOSAL_LIMITS, templateProposals } from '../demo/core.mjs';
import { RUBRIC } from '../demo/rubric.mjs';
import { SKILL_NAME, buildSkill } from '../scripts/build-skill.mjs';

const temp = await mkdtemp(join(tmpdir(), 'lift-skill-'));
test.after(() => rm(temp, { recursive: true, force: true }));
const folder = await buildSkill(join(temp, 'out'));
const skill = await readFile(join(folder, 'SKILL.md'), 'utf8');
const brief = { context: 'saas', goal: 'lead', friction: 'clarity', evidence: 'none' };
let count = 0;
async function check(input) {
  const file = join(temp, 'input-' + (++count) + '.json');
  await writeFile(file, typeof input === 'string' ? input : JSON.stringify(input));
  const r = spawnSync(process.execPath, [join(folder, 'scripts/check.mjs'), file], { encoding: 'utf8', cwd: temp, env: { PATH: process.env.PATH } });
  return { status: r.status, out: r.stdout, err: r.stderr };
}
const changed = change => { const proposals = templateProposals(brief); Object.assign(proposals[0], change); return { brief, proposals }; };

test('package follows the Agent Skills format and holds only the listed text files', async () => {
  const [, front, body] = /^---\n([\s\S]+?)\n---\n([\s\S]+)$/.exec(skill);
  const field = key => new RegExp('^' + key + ': (.+)$', 'm').exec(front)?.[1];
  assert.equal(field('name'), SKILL_NAME);
  assert.equal(basename(folder), SKILL_NAME);
  assert.match(SKILL_NAME, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(SKILL_NAME.length <= 64 && field('description').length <= 1024 && field('compatibility').length <= 500);
  assert.ok(!field('description').includes(': '), 'an unquoted YAML value must not contain a colon and space');
  const allowed = ['name', 'description', 'license', 'compatibility', 'metadata'];
  assert.ok([...front.matchAll(/^([a-z-]+):/gm)].every(m => allowed.includes(m[1])));
  assert.ok(body.split('\n').length < 500);
  const files = (await readdir(folder, { recursive: true, withFileTypes: true })).filter(f => !f.isDirectory());
  assert.ok(files.every(f => f.isFile()));
  assert.deepEqual(files.map(f => f.name).sort(), ['SKILL.md', 'check.mjs', 'context.mjs', 'core.mjs', 'rubric.md', 'templates.mjs', 'text-policy.mjs']);
  for (const link of body.matchAll(/\]\(([^)]+)\)/g)) await readFile(join(folder, link[1]));
  await assert.rejects(buildSkill(join(temp, 'out')), { code: 'EEXIST' });
});

test('instructions list the real values, fields and rubric', async () => {
  for (const value of [...CONTEXTS, ...GOALS, ...FRICTIONS, ...EVIDENCE_LEVELS, ...Object.keys(PROPOSAL_LIMITS), 'reasonDirection', 'effort']) assert.ok(skill.includes('`' + value + '`') || skill.includes('"' + value + '"'), value);
  const rubric = await readFile(join(folder, 'references/rubric.md'), 'utf8');
  for (const r of RUBRIC) for (const a of r.anchors) assert.ok(rubric.includes(a));
  const example = JSON.parse(/```json\n([\s\S]+?)```/.exec(skill)[1]);
  assert.equal((await check(example)).status, 0);
});

test('packaged checker uses no network, subprocess, environment or write access', async () => {
  for (const file of ['scripts/check.mjs', 'scripts/lib/context.mjs', 'scripts/lib/core.mjs', 'scripts/lib/templates.mjs', 'scripts/lib/text-policy.mjs']) {
    assert.doesNotMatch(await readFile(join(folder, file), 'utf8'), /\bfetch\s*\(|child_process|process\.env|writeFile|node:(?:http|https|net|tls)|\beval\s*\(|new Function/, file);
  }
});

test('valid proposals give an unreviewed draft that is labeled as agent-written', async () => {
  const r = await check(changed({}));
  assert.equal(r.status, 0);
  assert.match(r.out, /UNREVIEWED\. Written by an AI agent/);
  assert.match(r.out, /self-reported, not inspected/);
  assert.match(r.out, /misses most other bad wording/);
  assert.equal(r.out.match(/^- \[ \] /gm).length, PERSON_CHECKS.length);
  assert.ok(r.out.indexOf('- [ ] ') < r.out.indexOf('\n## 1. '));
  assert.equal((r.out.match(/^## \d\. /gm) ?? []).length, 3);
  assert.match(r.out, /Lead completion rate \(primary\)/);
  assert.equal((r.out.match(/^- Check the reason: .+ \(expected to (?:rise|fall)\)\. /gm) ?? []).length, 3);
});

test('problems name the field and rule, and never repeat the rejected text', async () => {
  for (const [input, expected] of [
    [changed({ rationale: 'this may lift SECRETWORD by 20%' }), /proposal 1: rationale NUMERIC_CLAIM/],
    [changed({ variant: 'Show a fake SECRETWORD review' }), /proposal 1: variant DECEPTIVE_PATTERN/],
    [changed({ rationale: 'people like SECRETWORD' }), /rationale must use may, might or could/],
    [changed({ primaryMetric: 'SECRETWORD' }), /needs exactly these fields/],
    [changed({ title: templateProposals(brief)[1].title }), /proposals 1 and 2 have nearly the same title/],
    [changed({ effort: 'tiny' }), /effort must be/],
    [changed({ reasonDirection: 'SECRETWORD' }), /reasonDirection must be rise or fall/],
    [changed({ reasonSignal: 'Lead completion rate' }), /reasonSignal must differ from the guardrail and the metrics/],
    [{ brief: { ...brief, context: 'SECRETWORD' }, proposals: templateProposals(brief) }, /brief must use only/],
    [{ brief, proposals: [] }, /exactly three/],
    ['{ SECRETWORD', /must be JSON/],
    [' '.repeat(40_000), /larger than/]
  ]) {
    const r = await check(input);
    assert.equal(r.status, 1);
    assert.match(r.err, expected);
    assert.equal(r.out, '');
    assert.ok(!r.err.includes('SECRETWORD'));
  }
});

test('checker reads only a regular file within the size limit', async () => {
  const run = path => spawnSync(process.execPath, [join(folder, 'scripts/check.mjs'), path], { encoding: 'utf8', cwd: temp, timeout: 10_000 });
  const target = join(temp, 'target.json'), link = join(temp, 'link.json'), pipe = join(temp, 'pipe.json');
  await writeFile(target, JSON.stringify(changed({})));
  assert.equal(run(target).status, 0);
  await symlink(target, link);
  assert.equal(spawnSync('mkfifo', [pipe]).status, 0);
  for (const path of [link, pipe, temp, '/dev/zero']) {
    const r = run(path);
    assert.equal(r.status, 1, path);
    assert.match(r.stderr, /must be a regular file/);
  }
  assert.equal(run(join(temp, 'missing.json')).status, 1);
  // Exactly at the limit is read; one byte more is refused.
  const json = JSON.stringify(changed({}));
  await writeFile(target, json + ' '.repeat(32_768 - json.length));
  assert.equal(run(target).status, 0);
  await writeFile(target, json + ' '.repeat(32_769 - json.length));
  assert.match(run(target).stderr, /larger than/);
});
