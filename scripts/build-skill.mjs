// Packages the optional agent skill into a new folder. It installs, uploads and publishes nothing.
//   node scripts/build-skill.mjs <new-parent-folder>
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RUBRIC, RUBRIC_VERSION } from '../demo/rubric.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SKILL_NAME = 'liftharrier-hypotheses';
// The checker reuses the product's own rules, so the skill cannot drift from the app.
const sources = Object.freeze([
  ['skill/SKILL.md', 'SKILL.md'],
  ['skill/check.mjs', 'scripts/check.mjs'],
  ['demo/core.mjs', 'scripts/lib/core.mjs'],
  ['demo/context.mjs', 'scripts/lib/context.mjs'],
  ['demo/templates.mjs', 'scripts/lib/templates.mjs'],
  ['demo/text-policy.mjs', 'scripts/lib/text-policy.mjs']
]);

const rubricText = () => [
  '# Hypothesis rubric', '', 'Version: ' + RUBRIC_VERSION + '. For a human reviewer. Use it to find weak ideas, not to grade them.', '',
  ...RUBRIC.flatMap(r => ['## ' + r.key, '', r.question, '', ...r.anchors.map((a, score) => '- ' + score + ': ' + a), ''])
].join('\n');

export async function buildSkill(parent) {
  const files = [];
  for (const [source, target] of sources) {
    const info = await lstat(join(root, source));
    if (!info.isFile() || info.isSymbolicLink()) throw Error('Unsafe skill source: ' + source);
    files.push([target, await readFile(join(root, source), 'utf8')]);
  }
  files.push(['references/rubric.md', rubricText()]);
  const out = join(parent, SKILL_NAME);
  // Refuse an existing parent, so nothing is overwritten.
  await mkdir(parent);
  for (const folder of ['', 'scripts', 'scripts/lib', 'references']) await mkdir(join(out, folder));
  for (const [target, text] of files) await writeFile(join(out, target), text, { flag: 'wx' });
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) { console.error('Usage: build-skill.mjs <new-parent-folder>'); process.exitCode = 1; }
  else console.log('Built ' + await buildSkill(process.argv[2]) + '. Not installed or published.');
}
