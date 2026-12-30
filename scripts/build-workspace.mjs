// Packages the unreleased workspace page by itself. The public preview package does not contain it.
//   node scripts/build-workspace.mjs <new-folder>
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const workspaceFiles = [
  ['workspace.html', 'index.html'],
  ...['instrument.css', 'tool.css', 'lift.css', 'workspace.css', 'workspace-app.mjs', 'opportunities.mjs', 'portable.mjs', 'backlog.mjs', 'plain-data.mjs', 'proposal-prompt.mjs', 'core.mjs', 'context.mjs', 'templates.mjs', 'text-policy.mjs', 'harrier-icon.png', 'barlow-ofl.txt', 'ibm-plex-mono-ofl.txt'].map(name => [name, name])
];
export async function buildWorkspace(output) {
  const files = [];
  for (const [source, name] of workspaceFiles) {
    const info = await lstat(join(root, 'demo', source));
    if (!info.isFile() || info.isSymbolicLink()) throw Error('Unsafe workspace source: ' + source);
    const bytes = await readFile(join(root, 'demo', source));
    files.push({ name, bytes, sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  await mkdir(output); // Refuses an existing folder.
  for (const { name, bytes } of files) await writeFile(join(output, name), bytes, { flag: 'wx' });
  await writeFile(join(output, 'preview-manifest.json'), JSON.stringify({ product: 'LiftHarrier', kind: 'unreleased-workspace', productionReady: false, files: files.map(({ name, sha256, bytes }) => ({ name, sha256, size: bytes.length })) }, null, 2) + '\n', { flag: 'wx' });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) { console.error('Usage: build-workspace.mjs <new-folder>'); process.exitCode = 1; }
  else { await buildWorkspace(process.argv[2]); console.log('Unreleased workspace built. Not a release artifact.'); }
}
