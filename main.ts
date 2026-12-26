// Hands in HEFTHOLD: copies game/ and screenshots/ to the output folder and writes dossier.json, the summary the judge reads.
// Run it here with: MAKEFUN_OUTPUT_DIR=out node main.ts   (without that variable it writes to /output)
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The limits of this bounty's gate.
const limits: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Puts a fresh copy of one folder into the output, so that a file removed here does not linger there. */
function handOver(folder: string): void {
  const from = join(here, folder);
  if (!existsSync(from)) throw new Error(`${folder}/ is missing beside main.ts`);
  const to = join(output, folder);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

mkdirSync(output, { recursive: true });
for (const folder of ['game', 'screenshots']) handOver(folder);
try {
  const dossier = buildDossier(output, limits);
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`dossier.json: ${dossier.length} bytes`);
} catch (trouble) {
  if (!(trouble instanceof DossierError)) throw trouble;
  console.error(`no dossier.json: ${trouble.message}`);
  process.exitCode = 1;
}
