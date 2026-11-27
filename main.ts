// Lentera Household Budget — the hand-in program (Node 22, standard library only).
//
// The site itself is plain static files under app/ next to this file: no
// build step, nothing fetched from the network. This program gathers those
// files, plus screenshots/ when it exists, into the output directory and
// writes the dossier the judge reads, using the vendored make.fun library.
// vendor/makefun-frontend.ts must stay exactly as the kit shipped it: the
// scorer rebuilds the dossier with its own copy and compares the bytes.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader MAKEFUN_OUTPUT_DIR is unset and /output is used.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const appSource = join(repoRoot, 'app');
const shotsSource = join(repoRoot, 'screenshots');

// Fail early with a plain message when the site itself is missing, instead
// of copying an empty directory and failing later inside buildDossier.
if (!existsSync(join(appSource, 'index.html'))) {
  throw new Error('main.ts: app/index.html is missing — nothing to hand in');
}

mkdirSync(outputDir, { recursive: true });

// Start from a clean output tree so a stale file from an earlier run can
// never slip into the entry.
rmSync(join(outputDir, 'app'), { recursive: true, force: true });
rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
rmSync(join(outputDir, 'dossier.json'), { force: true });

cpSync(appSource, join(outputDir, 'app'), { recursive: true });
if (existsSync(shotsSource)) {
  cpSync(shotsSource, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps mirror the scorer's own limits: at most 4 screenshots of 256 KiB,
// app/ at most 993 files and directories and 16 MiB, and the dossier text
// capped at 160 KiB. An entry past any of them is refused here first.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
