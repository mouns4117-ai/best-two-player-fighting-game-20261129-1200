// Ember Clash — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into /output (or
// $MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with
// the vendored make.fun library, the summary the judge reads. It fails fast when
// the entry is not shippable: a missing game/, a missing index.html, no
// screenshots, or a dossier the library refuses. Run it locally first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this competition: the dossier text budget, the
// screenshots (at most 4, each at most 256 KiB), and the game tree limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exitCode = 1;
  process.exit(1);
}

// /output is a mount point in the grader: empty its contents, never the
// directory itself.
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

const gameDir = join(here, 'game');
if (!existsSync(join(gameDir, 'index.html')) || !statSync(join(gameDir, 'index.html')).isFile()) {
  fail('game/index.html is missing (the page a browser opens, at game/\'s root)');
}
const shotsDir = join(here, 'screenshots');
if (!existsSync(shotsDir)) {
  fail('screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
}
const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images (the gate wants 3 or 4)`);
}
// Fail fast on a screenshot the gate would refuse: a non-image, or one over
// the 256 KiB cap. Read only the first bytes; the dossier checks the rest.
for (const name of shots) {
  const path = join(shotsDir, name);
  if (statSync(path).size > caps.screenshots.max_bytes) {
    fail(`screenshots/${name} is over the 256 KiB cap`);
  }
  const head = Buffer.alloc(8);
  const fd = openSync(path, 'r');
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const isPng = head.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) {
    fail(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
}

cpSync(gameDir, join(out, 'game'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    fail(`no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  }
  throw err;
}

console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${shots.length} screenshots, game/ handed in)`);
