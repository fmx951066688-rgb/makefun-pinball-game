// Firefly Hollow — the entrypoint (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library, no network request).
// This program hands it in: it copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json, the summary the judge reads, with the
// vendored make.fun library. Outside the grader's container, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an
// entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under game/
// over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn() {
  if (!existsSync(join(here, 'game', 'index.html'))) {
    console.error('main.ts: game/index.html is missing — nothing to hand in.');
    process.exitCode = 1;
    return;
  }
  if (!existsSync(join(here, 'screenshots'))) {
    console.error('main.ts: screenshots/ is missing — the entry needs 3 or 4 screenshots.');
    process.exitCode = 1;
    return;
  }
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at its first refusal; the grader keeps a run's output, so
    // a local run is where you read this before you submit.
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(`main.ts: handed in game/ + screenshots/ + dossier.json to ${out}`);
  console.log(`main.ts: ${summarize(out)}`);
}

function summarize(dir: string): string {
  // One line per handed-in tree: entries and bytes, so a run's log shows the size.
  const count = (root: string): [number, number] => {
    let files = 0;
    let bytes = 0;
    const stack = [root];
    while (stack.length > 0) {
      const d = stack.pop()!;
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) {
          files++;
          bytes += statSync(p).size;
        }
      }
    }
    return [files, bytes];
  };
  const [gameFiles, gameBytes] = count(join(dir, 'game'));
  const [shotFiles, shotBytes] = count(join(dir, 'screenshots'));
  const dossierBytes = statSync(join(dir, 'dossier.json')).size;
  return `game/ ${gameFiles} files, ${gameBytes} bytes; screenshots/ ${shotFiles} files, ${shotBytes} bytes; dossier.json ${dossierBytes} bytes`;
}

handIn();
