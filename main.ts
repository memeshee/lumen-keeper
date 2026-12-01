// Lumen Keeper — entrypoint for make.fun's "Make the best arcade game" bounty.
//
// The game itself is game/: plain static files with no build step and no network
// request, opened at game/index.html. This program is the hand-in: it copies
// game/ and screenshots/ beside itself into /output (or $MAKEFUN_OUTPUT_DIR when
// run by hand) and writes /output/dossier.json with the kit's own buildDossier.
//
// Node 22.18+ runs this TypeScript as it is. Locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// It re-creates both output folders from scratch on every run, so two runs over
// the same sources produce the same tree and the same dossier bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_ROOT = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's caps, as the kit documents them. buildDossier refuses an entry
// that breaks one, and this file refuses it earlier with a clearer message.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface TreeStats {
  files: number;
  directories: number;
  bytes: number;
}

function statTree(root: string, label: string): TreeStats {
  const stats: TreeStats = { files: 0, directories: 0, bytes: 0 };
  const walk = (relativePath: string): void => {
    const absolute = relativePath === '' ? root : join(root, relativePath);
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      const child = relativePath === '' ? entry.name : `${relativePath}/${entry.name}`;
      const info = lstatSync(join(root, child));
      if (info.isSymbolicLink()) {
        throw new Error(`${label}/${child} is a symbolic link; the gate accepts plain files and directories only`);
      }
      if (info.isDirectory()) {
        stats.directories += 1;
        walk(child);
      } else if (info.isFile()) {
        stats.files += 1;
        stats.bytes += info.size;
      } else {
        throw new Error(`${label}/${child} is a special file; the gate accepts plain files and directories only`);
      }
    }
  };
  walk('');
  return stats;
}

function requireDirectory(path: string, label: string): void {
  if (!existsSync(path)) throw new Error(`${label}/ is missing; it must sit beside main.ts`);
  if (!lstatSync(path).isDirectory()) throw new Error(`${label} is not a directory`);
}

function publish(source: string, target: string, label: string): TreeStats {
  // A fresh copy every run: no stale file from an earlier build can survive into
  // the dossier, and the two grader runs see identical trees.
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
  const stats = statTree(target, label);
  if (stats.files + stats.directories > CAPS.game_max_files) {
    throw new Error(
      `${label}/ holds ${stats.files + stats.directories} files and directories; the cap is ${CAPS.game_max_files}`,
    );
  }
  if (stats.bytes > CAPS.game_max_bytes) {
    throw new Error(`${label}/ holds ${stats.bytes} bytes; the cap is ${CAPS.game_max_bytes}`);
  }
  return stats;
}

function main(): void {
  if (OUTPUT_ROOT === resolve(REPO_ROOT)) {
    throw new Error('MAKEFUN_OUTPUT_DIR must not be the repository itself');
  }

  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  requireDirectory(gameDir, 'game');
  requireDirectory(shotsDir, 'screenshots');

  // Fail before copying if the page the scorer opens is not there.
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !lstatSync(indexHtml).isFile()) {
    throw new Error('game/index.html is missing; the page must be a file at the root of game/');
  }

  const shots = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length < 3) {
    throw new Error(`screenshots/ holds ${shots.length} image(s); the gate wants 3 or 4`);
  }

  mkdirSync(OUTPUT_ROOT, { recursive: true });
  const game = publish(gameDir, join(OUTPUT_ROOT, 'game'), 'game');
  const shotsStats = publish(shotsDir, join(OUTPUT_ROOT, 'screenshots'), 'screenshots');

  try {
    const dossier = buildDossier(OUTPUT_ROOT, CAPS);
    writeFileSync(join(OUTPUT_ROOT, 'dossier.json'), dossier);
    console.log(
      `lumen-keeper: game/ ${game.files} files in ${game.directories} directories (${game.bytes} bytes), ` +
        `screenshots/ ${shotsStats.files} images, dossier.json ${Buffer.byteLength(dossier)} bytes at ${OUTPUT_ROOT}`,
    );
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(`lumen-keeper: buildDossier refused the entry: ${error.message}`);
    process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  console.error(`lumen-keeper: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
