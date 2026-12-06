/**
 * Builds one standalone game for deploying: type-checks it, builds it into
 * its own `dist/`, and checks that the build holds one copy of
 * `@mvtjs/utils`.
 *
 * Usage:  npm run build:game -- <id>                (from the repo's root)
 *         GAME_BASE_URL=/<repo>/demo/ npm run build:game -- <id>
 *
 * The game is built for `/<id>/`, the path the dev server serves it at,
 * unless `GAME_BASE_URL` says where it will be served, as a deploy does.
 * In Git Bash, set `MSYS_NO_PATHCONV=1` too, or Git Bash turns the base into
 * a Windows path.
 */

import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import process from 'node:process';
import { build } from 'vite';
import { findGameDir, GAMES_DIR } from './find-game-dirs.ts';

const REPO_ROOT = join(GAMES_DIR, '..', '..');
/** TypeScript's compiler, from this repo's root `node_modules`, where the game finds its packages too. */
const TSC = join(REPO_ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
/** The check that a build holds one copy of `@mvtjs/utils`, which takes the folder to check. */
const ONE_COPY_CHECK = join(REPO_ROOT, 'packages', 'internal', 'checks', 'scripts', 'one-copy-of-utils.ts');

let dir: string;
try {
    dir = findGameDir(process.argv[2]);
}
catch (error) {
    console.error(error instanceof Error ? error.message : error);
    console.error('Usage: npm run build:game -- <id>');
    process.exit(1);
}

runNode(TSC, '-p', dir);
await build({ configFile: join(dir, 'vite.config.ts') });
runNode(ONE_COPY_CHECK, join(dir, 'dist'));

/** Runs a script in Node, as this script runs, and stops here if it fails. */
function runNode(script: string, ...args: string[]): void {
    const result = spawnSync(process.execPath, [script, ...args], { stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status ?? 1);
}
