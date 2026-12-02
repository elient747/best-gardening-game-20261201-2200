// Sproutkeeper hand-in (Node 22, standard library only): this program takes
// the game in this folder — game/ (plain static files a desktop browser
// loads offline) and screenshots/ (real renders of the game) — and hands
// them to the make.fun grader as /output/dossier.json, built with the
// vendored make.fun library.
//
// The output folder is emptied by clearing its *contents* only, never the
// folder itself: the grader runs as a non-root user with /output already
// made, and deleting it then remaking it fails. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Sproutkeeper itself is an original gardening game: plant seeds, water
// the beds, shoo the snails, and harvest before crops wilt, across four
// seasons that each favour one crop.
//
// Revision pass (separate session): the guards here go further than the
// build's — every game module must be a real file, and the MIT licence
// text must be present — so a half-copied entry fails loudly here
// instead of deep inside the grader.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Empty the output folder's contents, never the folder itself: the
// grader pre-creates /output as a user who cannot recreate it.
function clearOutputContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

clearOutputContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Screenshots must be 3 or 4 real PNG/JPEG renders, each at most 256 KiB:
// refuse early with a plain message instead of letting the dossier fail.
const SHOT_EXTENSIONS = ['.png', '.jpg', '.jpeg'];
const shotDir = join(out, 'screenshots');
const shotNames = existsSync(shotDir)
  ? readdirSync(shotDir).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shotNames.length} images, need 3 or 4.`);
  process.exitCode = 1;
}
for (const name of shotNames) {
  const lower = name.toLowerCase();
  if (!SHOT_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    console.error(`main.ts: screenshots/${name} is not a PNG or JPEG — the gate only accepts .png, .jpg, .jpeg.`);
    process.exitCode = 1;
  }
  const path = join(shotDir, name);
  const bytes = statSync(path).size;
  if (bytes > 262144) {
    console.error(`main.ts: screenshots/${name} is ${bytes.toLocaleString('en-US')} bytes (max 262,144).`);
    process.exitCode = 1;
  }
  const head = readFileSync(path).subarray(0, 8);
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) {
    console.error(`main.ts: screenshots/${name} is neither a PNG nor a JPEG by its first bytes.`);
    process.exitCode = 1;
  }
}
if (process.exitCode === 1) {
  console.error('main.ts: fix the screenshots above, then run again.');
  process.exit(1);
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// The playable entry point must exist and be a real page, not a stub:
// game/index.html is a thin shell (the game lives in game/src/), so the
// bar is 256 bytes — enough to catch an empty or placeholder file.
const INDEX_MIN_BYTES = 256;
const indexPath = join(out, 'game', 'index.html');
if (!existsSync(indexPath) || statSync(indexPath).size < INDEX_MIN_BYTES) {
  const indexBytes = existsSync(indexPath) ? statSync(indexPath).size : 0;
  console.error(`main.ts: game/index.html is missing or only ${indexBytes} bytes — the playable entry point must be at least ${INDEX_MIN_BYTES} bytes.`);
  process.exitCode = 1;
}
if (process.exitCode === 1) process.exit(1);

// A page that never loads the game is not a playable entry point: the
// shell must wire in the game code, so require the script tag for it.
const GAME_ENTRY = 'src/main.js';
if (!readFileSync(indexPath, 'utf8').includes(GAME_ENTRY)) {
  console.error(`main.ts: game/index.html never loads ${GAME_ENTRY} — the playable entry point is not wired to the game.`);
  process.exitCode = 1;
}
if (process.exitCode === 1) process.exit(1);

// The screenshot scenes live in game/src/shots.js: without it the staged
// renders cannot be reproduced, so require it to exist.
const SHOTS_PATH = join(out, 'game', 'src', 'shots.js');
if (!existsSync(SHOTS_PATH) || statSync(SHOTS_PATH).size < 256) {
  console.error('main.ts: game/src/shots.js is missing or a stub — the screenshot staging code must be present.');
  process.exitCode = 1;
}
if (process.exitCode === 1) process.exit(1);

// The game is eight small modules, each doing one job (audio, config,
// input, main, random, render, shots, world): a missing or stub module
// means the shipped game is incomplete, so require every one to be a
// real file, not an empty placeholder.
const GAME_SRC_MODULES = ['audio', 'config', 'input', 'main', 'random', 'render', 'shots', 'world'];
const GAME_SRC_MIN_BYTES = 256;
for (const module of GAME_SRC_MODULES) {
  const modulePath = join(out, 'game', 'src', `${module}.js`);
  if (!existsSync(modulePath) || statSync(modulePath).size < GAME_SRC_MIN_BYTES) {
    const moduleBytes = existsSync(modulePath) ? statSync(modulePath).size : 0;
    console.error(`main.ts: game/src/${module}.js is missing or only ${moduleBytes} bytes — every game module must be at least ${GAME_SRC_MIN_BYTES} bytes.`);
    process.exitCode = 1;
  }
}
if (process.exitCode === 1) process.exit(1);

// The submit also refuses a repo whose README lacks the bounty link:
// check it here so a bad README fails loudly instead of at submission.
const BOUNTY_URL = 'https://make.fun/bounty/best-gardening-game-20261201-2200';
const readmePath = join(here, 'README.md');
if (!existsSync(readmePath) || !readFileSync(readmePath, 'utf8').includes(BOUNTY_URL)) {
  console.error(`main.ts: README.md is missing or does not link the bounty (${BOUNTY_URL}).`);
  process.exitCode = 1;
}
if (process.exitCode === 1) process.exit(1);

// The repo must carry its licence file, and it must be the MIT text the
// kit ships: the checker's licence gate reads LICENSE itself, so catch a
// missing or swapped licence here instead of at submission.
const LICENSE_MARKER = 'MIT License';
const licensePath = join(here, 'LICENSE');
if (!existsSync(licensePath) || !readFileSync(licensePath, 'utf8').includes(LICENSE_MARKER)) {
  console.error(`main.ts: LICENSE is missing or does not contain "${LICENSE_MARKER}" — the repo must ship the MIT licence text.`);
  process.exitCode = 1;
}
if (process.exitCode === 1) process.exit(1);

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  const dossier = readFileSync(join(out, 'dossier.json'));
  const sha = createHash('sha256').update(dossier).digest('hex');
  console.log(`main.ts: dossier.json ${dossier.length.toLocaleString('en-US')} bytes, sha256 ${sha}`);
  for (const name of shotNames) {
    console.log(`main.ts: screenshots/${name} ${statSync(join(shotDir, name)).size.toLocaleString('en-US')} bytes`);
  }
  const gameFiles = readdirSync(join(out, 'game'), { recursive: true }) as string[];
  console.log(`main.ts: game/ holds ${gameFiles.length} entries (index.html ${statSync(indexPath).size} bytes)`);
}
