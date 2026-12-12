// When the Mountain Calls — hand-in program.
//
// The game itself is the static page under game/ (open game/index.html in a
// desktop browser; no build, no network). This program only hands it in: it
// stages game/ and screenshots/ into the output directory and writes
// dossier.json with the kit library, exactly as the gate rebuilds it.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this bounty publishes for its dossier gate. Only text_max_bytes
// shapes the dossier bytes; the rest make this program refuse exactly where
// the scorer would, instead of handing in an entry the gate then rejects.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function stageTree(name: string): number {
  const src = join(here, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) throw new Error(`missing ${name}/ beside main.ts`);
  // Clear only what a previous run staged; the output directory itself is
  // the grader's mount and must never be removed.
  rmSync(dst, { recursive: true, force: true });
  mkdirSync(dst, { recursive: true });
  let files = 0;
  const walk = (rel: string): void => {
    const entries = readdirSync(join(src, rel), { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const child = rel ? join(rel, entry.name) : entry.name;
      if (entry.isDirectory()) {
        mkdirSync(join(dst, child), { recursive: true });
        walk(child);
      } else if (entry.isFile()) {
        copyFileSync(join(src, child), join(dst, child));
        files += 1;
      } else {
        throw new Error(`${name}/${child} is not a plain file`);
      }
    }
  };
  walk('');
  return files;
}

mkdirSync(outDir, { recursive: true });
// Drop any dossier a previous run left, so a failed staging can never
// leave a stale dossier beside fresh game files. Nothing here reads a
// clock or a random source: two runs write byte-identical output.
rmSync(join(outDir, 'dossier.json'), { force: true });
const gameFiles = stageTree('game');
const shotFiles = stageTree('screenshots');
if (!existsSync(join(outDir, 'game', 'index.html'))) {
  throw new Error('game/index.html did not stage');
}
if (shotFiles < 3 || shotFiles > CAPS.screenshots.max) {
  throw new Error(`screenshots/ must hold 3 to ${CAPS.screenshots.max} images, staged ${shotFiles}`);
}

const dossier = buildDossier(outDir, CAPS);
const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
// Read it back: a dossier that does not parse is a hand-in the judge
// never sees, so fail here rather than at the gate.
JSON.parse(Buffer.from(dossier).toString('utf8'));

const bytes = statSync(dossierPath).size;
console.log(
  `handed in: game/ ${gameFiles} file(s), screenshots/ ${shotFiles} file(s), ` +
    `dossier.json ${bytes} byte(s) -> ${outDir}`,
);
