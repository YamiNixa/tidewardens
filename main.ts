// Tidewardens hand-in program. Copies the static game and its screenshots
// into the output directory and writes the dossier the judge reads.
// Paths resolve from this file's own location, never the working directory:
// the grader runs us from / with the repository mounted read-only.

import { chmodSync, copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  chmodSync(targetDir, 0o755);
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const sourcePath = join(sourceDir, entry);
    const targetPath = join(targetDir, entry);
    if (statSync(sourcePath).isDirectory()) {
      copyTree(sourcePath, targetPath);
    } else {
      copyFileSync(sourcePath, targetPath);
      chmodSync(targetPath, 0o644);
    }
  }
}

mkdirSync(outputRoot, { recursive: true });
chmodSync(outputRoot, 0o755);
copyTree(join(repoRoot, 'game'), join(outputRoot, 'game'));
copyTree(join(repoRoot, 'screenshots'), join(outputRoot, 'screenshots'));

const dossierBytes = buildDossier(outputRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputRoot, 'dossier.json'), dossierBytes);
chmodSync(join(outputRoot, 'dossier.json'), 0o644);
