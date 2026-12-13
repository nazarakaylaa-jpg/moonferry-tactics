// Moonferry Tactics — entry builder.
//
// Copies the static game and its screenshots into the output directory
// (MAKEFUN_OUTPUT_DIR, default /output) and writes dossier.json using the
// kit's buildDossier, so the dossier always matches the shipped files.
// The output directory itself is never removed — only its contents are
// refreshed — because the grader owns that directory.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function refreshContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): number {
  if (!existsSync(from)) {
    throw new Error(`missing required directory: ${from}`);
  }
  cpSync(from, to, { recursive: true });
  let count = 0;
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(d, entry.name));
      else count++;
    }
  };
  walk(to);
  return count;
}

refreshContents(outputDir);
const gameFiles = copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
const shots = copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(
  `Moonferry Tactics: ${gameFiles} game files, ${shots} screenshots, ` +
  `dossier.json ${dossier.byteLength} bytes -> ${outputDir}`,
);
