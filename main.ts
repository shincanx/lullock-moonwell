// Lullock — Moonwell: the hand-in program.
//
// The grader runs this file (Node 22, standard library only) in a fresh
// container with no network: the repository is read-only at /bot and the
// output directory is writable at /output. This program copies the game and
// its screenshots into the output directory and writes /output/dossier.json
// with buildDossier from the house library in vendor/makefun-game.ts — the
// same library the gate uses to rebuild the dossier and compare it byte
// for byte. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory starts empty in the grader's fresh container, so
// nothing stale needs clearing; the copies below overwrite what they write.
mkdirSync(outDir, { recursive: true });

// The game as static files, and the screenshots of it running.
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

// The dossier: the gate's caps for this bounty, from its gate.json.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

const shotNames = JSON.parse(new TextDecoder().decode(dossier)).images.map((i) => i.name);
console.log(`Lullock — Moonwell handed in: dossier.json (${dossier.length} bytes)`);
console.log(`Screenshots handed in: ${shotNames.join(', ')}`);
