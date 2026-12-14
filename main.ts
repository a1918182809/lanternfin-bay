// Lanternfin Bay — hand-in program (Node 22, standard library only).
//
// The game is the static site in game/ (index.html + ES modules + CSS, no build step, no network).
// This program copies game/ and screenshots/ from beside this file into the output directory and
// writes dossier.json with the vendored make.fun library, which is what the judge reads.
//
// Play it locally:   node serve.ts            -> http://localhost:8080
// Try the hand-in:   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's caps for this bounty (4 screenshots of at most 256 KiB, a bounded game/ tree). */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Copy one top-level folder of the repository into the output directory. */
function copyFolder(name: string, required: boolean): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) {
    if (required) throw new Error(`${name}/ is missing beside main.ts`);
    mkdirSync(join(outDir, name), { recursive: true });
    return;
  }
  cpSync(from, join(outDir, name), { recursive: true });
}

/** A short inventory line for the log: how many files and bytes a folder holds. */
function inventory(dir: string): string {
  let files = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) { files += 1; bytes += statSync(p).size; }
    }
  };
  walk(dir);
  return `${files} files, ${bytes.toLocaleString('en-US')} bytes`;
}

/** The bounty wants 3 or 4 screenshots of at most 256 KiB each; warn early (the dossier builder enforces the caps). */
function checkScreenshots(): void {
  const dir = join(repoDir, 'screenshots');
  if (!existsSync(dir)) { console.warn('main.ts: warning: no screenshots/ folder'); return; }
  const shots = readdirSync(dir).filter((n) => /\.(jpe?g|png)$/i.test(n) && !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) console.warn(`main.ts: warning: ${shots.length} screenshots (the bounty asks for 3 or 4)`);
  for (const name of shots) {
    const bytes = statSync(join(dir, name)).size;
    if (bytes > caps.screenshots!.max_bytes!) console.warn(`main.ts: warning: screenshots/${name} is ${bytes} bytes (max ${caps.screenshots!.max_bytes})`);
  }
  console.log(`cover: screenshots/${shots[0] ?? '(none)'}`);
}

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  checkScreenshots();
  copyFolder('game', true);
  copyFolder('screenshots', false);
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`Lanternfin Bay handed in: game/ (${inventory(join(outDir, 'game'))}), screenshots/ (${inventory(join(outDir, 'screenshots'))})`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
