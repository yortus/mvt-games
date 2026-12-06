/**
 * Type-checks each standalone game in `packages/games/`, with `tsc -p` and
 * the game's own `tsconfig.json`.
 *
 * Usage:  npm run typecheck   (from the repo's root: `tsc -b`, then this)
 *
 * The root `tsconfig.json` lists this repo's own packages for `tsc -b`. It
 * can't list the games, since a reference to a folder that isn't there
 * fails, and most checkouts hold no games. So the games are checked one at
 * a time, after the rest.
 */

import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import process from 'node:process';
import { findGameDirs, GAMES_DIR } from './find-game-dirs.ts';

/** TypeScript's compiler, from this repo's root `node_modules`, where the games find their packages too. */
const TSC = join(GAMES_DIR, '..', '..', 'node_modules', 'typescript', 'bin', 'tsc');

const failed: string[] = [];
for (const dir of findGameDirs()) {
    const id = basename(dir);
    console.log(`Type-checking ${id}`);
    const result = spawnSync(process.execPath, [TSC, '-p', dir], { stdio: 'inherit' });
    if (result.status !== 0) failed.push(id);
}
if (failed.length > 0) {
    console.error(`These games don't type-check: ${failed.join(', ')}`);
    process.exit(1);
}
