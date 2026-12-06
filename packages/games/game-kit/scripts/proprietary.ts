/**
 * Brings a proprietary game into this checkout: a game kept in a private
 * repo of its own, which lives in `packages/games/<id>/`, where this repo's
 * `.gitignore` leaves it out.
 *
 * Usage:  npm run proprietary -- clone <repo-url>
 *         npm run proprietary -- worktree <id> <branch>
 *
 * `clone` clones the game's repo into `packages/games/<id>/`, where `<id>` is
 * the repo's name. It takes the URL, so no private repo's name is written
 * into this repo.
 *
 * `worktree` is for a worktree of this repo, such as an agent's in
 * `.claude/worktrees/`, which holds none of the games, since git ignores
 * them. It adds a worktree of the game's repo, from its clone in the main
 * checkout, at `packages/games/<id>/` in this one, on `<branch>`. That's an
 * existing branch, or a new one from the clone's current commit. So each
 * worktree of this repo has a branch of the game of its own.
 *
 * Nothing needs installing: a game finds its packages in this repo's
 * `node_modules`.
 */

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { GAMES_DIR } from './find-game-dirs.ts';

const REPO_ROOT = resolve(GAMES_DIR, '..', '..');
const USAGE = 'Usage: npm run proprietary -- clone <repo-url>\n       npm run proprietary -- worktree <id> <branch>';

const [command, ...args] = process.argv.slice(2);
try {
    if (command === 'clone' && args.length === 1) cloneGame(args[0]);
    else if (command === 'worktree' && args.length === 2) addGameWorktree(args[0], args[1]);
    else throw new Error(USAGE);
}
catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

function cloneGame(url: string): void {
    // The repo's name, the last step of its URL, without `.git`
    const id = url.replace(/\/+$/, '').split(/[/:]/).at(-1)?.replace(/\.git$/, '') ?? '';
    const dir = checkGameDir(id);
    git(REPO_ROOT, 'clone', url, dir);
    console.log(`Cloned ${id} into ${relative(REPO_ROOT, dir)}`);
}

function addGameWorktree(id: string, branch: string): void {
    const mainCheckout = findMainCheckout();
    if (isSamePath(mainCheckout, REPO_ROOT)) {
        throw new Error('This is the main checkout, not a worktree of it. To bring a game here, use `npm run proprietary -- clone <repo-url>`.');
    }
    const clone = join(mainCheckout, relative(REPO_ROOT, GAMES_DIR), id);
    if (!existsSync(join(clone, '.git'))) {
        throw new Error(`The main checkout has no clone of ${id} at ${clone}. Clone it there first, with \`npm run proprietary -- clone <repo-url>\`.`);
    }
    const dir = checkGameDir(id);
    // An existing branch, local or on the game's remote, is checked out, and
    // git makes a remote one local. Any other branch is made
    const isKnown = hasRef(clone, `refs/heads/${branch}`) || hasRef(clone, `refs/remotes/origin/${branch}`);
    if (isKnown) git(clone, 'worktree', 'add', dir, branch);
    else git(clone, 'worktree', 'add', '-b', branch, dir);
    console.log(`Added a worktree of ${id} at ${relative(REPO_ROOT, dir)}, on ${branch}`);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * The folder a game called `id` goes in, once it's checked that the id is
 * one, that the folder is free, and that this repo ignores it. The last
 * means that the game can never be committed to this repo by mistake.
 */
function checkGameDir(id: string): string {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || id === 'game-kit') {
        throw new Error(`${id || 'That'} isn't a game's id: an id is lower-kebab-case, and names the game's repo.`);
    }
    const dir = join(GAMES_DIR, id);
    if (existsSync(dir)) throw new Error(`${relative(REPO_ROOT, dir)} is there already.`);
    if (!isIgnored(dir)) {
        throw new Error(`This repo's .gitignore doesn't leave out ${relative(REPO_ROOT, dir)}, so the game could be committed to it. Nothing was done.`);
    }
    return dir;
}

/** The main checkout of this repo, which holds its `.git` folder, whichever worktree this script runs in. */
function findMainCheckout(): string {
    const commonDir = git(REPO_ROOT, 'rev-parse', '--path-format=absolute', '--git-common-dir');
    return dirname(commonDir);
}

function isIgnored(path: string): boolean {
    try {
        git(REPO_ROOT, 'check-ignore', '--quiet', '--no-index', relative(REPO_ROOT, path));
        return true;
    }
    catch {
        return false;
    }
}

function hasRef(repo: string, ref: string): boolean {
    try {
        git(repo, 'rev-parse', '--verify', '--quiet', ref);
        return true;
    }
    catch {
        return false;
    }
}

/** Two paths name the same folder. Windows ignores case, and Git writes forward slashes. */
function isSamePath(a: string, b: string): boolean {
    const normalize = (path: string): string => (process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path));
    return normalize(a) === normalize(b);
}

/** Runs git in `cwd`, and returns what it printed. Throws if it fails, with git's own message shown. */
function git(cwd: string, ...args: string[]): string {
    return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
}
