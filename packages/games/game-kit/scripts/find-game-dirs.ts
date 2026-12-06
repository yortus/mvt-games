/**
 * Finds the standalone games in this repo. Each is a folder in
 * `packages/games/`, beside the game kit's, with a `vite.config.ts`. A game
 * kept in a private repo of its own is a clone of that repo there, which
 * this repo's `.gitignore` leaves out, so a checkout may hold any number of
 * them, or none.
 *
 * The tools that work on every game ask this, so the rule for what counts as
 * a game lives in one place: the type-check, the test run's visual test
 * projects, the dev server, and the root scripts that take a game's id.
 */

import { existsSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * The folder of each standalone game, in order of their ids. The folder's
 * name is the game's id. A folder without a `vite.config.ts`, such as one
 * left behind by a removed worktree, isn't a game.
 */
export function findGameDirs(): string[] {
    return readdirSync(GAMES_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== KIT_FOLDER)
        .map((entry) => join(GAMES_DIR, entry.name))
        .filter((dir) => existsSync(join(dir, 'vite.config.ts')))
        .sort();
}

/**
 * The folder of the game whose id is `id`, for a script that takes a game's
 * id. It throws if there's no such game, naming the games there are.
 */
export function findGameDir(id: string | undefined): string {
    const dirs = findGameDirs();
    const dir = dirs.find((d) => basename(d) === id);
    if (dir !== undefined) return dir;
    const ids = dirs.map((d) => basename(d)).join(', ') || 'none';
    const asked = id === undefined ? 'No game was named' : `There's no game called ${id} in packages/games/`;
    throw new Error(`${asked}. The games here: ${ids}.`);
}

/** The folder that holds the games, and the game kit: `packages/games/`. */
export const GAMES_DIR = resolve(import.meta.dirname, '..', '..');

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The game kit's own folder, which isn't a game. */
const KIT_FOLDER = 'game-kit';
