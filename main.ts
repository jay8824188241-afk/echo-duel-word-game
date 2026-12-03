// Echo Duel hand-in program (Node 22, standard library only).
//
// The game is the static site under game/: index.html plus its ES modules
// and stylesheet, playable offline in a desktop browser. This program
// copies game/ and screenshots/ beside this file into /output and writes
// /output/dossier.json with the vendored make.fun library, so the dossier
// the judge reads is exactly the one the gate rebuilds.
//
// Play locally:  node serve.ts        then open http://localhost:8080
// Hand in here:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse, so a local run fails first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const problem of localProblems(out)) console.error(`  ${problem}`);
  process.exitCode = 1;
}

/** Plain-language list of cap problems a local run can spot before submit. */
function localProblems(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} files; the gate wants 3 or 4`);
    }
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes; the cap is 262144`);
      if (!/\.(png|jpe?g)$/i.test(name)) problems.push(`screenshots/${name} is not a PNG or JPEG name`);
    }
  } else {
    problems.push('screenshots/ is missing');
  }
  const indexPath = join(dir, 'game', 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  else if (statSync(indexPath).size > 1048576) problems.push('game/index.html is over 1 MiB');
  return problems;
}
