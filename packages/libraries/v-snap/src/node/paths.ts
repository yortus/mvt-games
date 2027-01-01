import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** This package's own folder. */
export const PACKAGE_DIR = resolve(import.meta.dirname, '..', '..');

/** The folder that holds the calibration set's reference images, in a folder for each set of browsers that draw them alike. */
export const CALIBRATION_DIR = join(PACKAGE_DIR, 'src', 'browser', 'calibration-images');

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the root of the repository that holds the folder that Vitest runs
 * in, or that folder if it isn't in one. It's a function, not a constant,
 * because v-snap's commands change that folder to the one that holds the config
 * they use.
 */
export function findRepoRoot(): string {
    const start = process.cwd();
    let root = REPO_ROOTS.get(start);
    if (root === undefined) {
        root = findRepository(start) ?? resolve(start);
        REPO_ROOTS.set(start, root);
    }
    return root;
}

/** Returns the top folder of the git repository that holds a folder, or undefined if none does. In a worktree, `.git` is a file rather than a folder, which works the same. */
export function findRepository(folder: string): string | undefined {
    for (let dir = resolve(folder); ; dir = dirname(dir)) {
        if (existsSync(join(dir, '.git'))) return dir;
        if (dirname(dir) === dir) return undefined;
    }
}

/** Returns the folder where a failing actual image and its diff are written, mirroring the repository. */
export function findOutDir(): string {
    return join(findRepoRoot(), '.vitest', 'vsnap');
}

/** Returns the cache of the references that passed their checks, with each one's size and time, so that a reference isn't decoded again until it changes. */
export function findCheckCacheFile(): string {
    return join(findOutDir(), 'reference-checks.json');
}

/**
 * Returns where a failing image's actual image and diff go, from its
 * reference's path, without `.png`. The output folder mirrors the
 * repository. A reference outside the repository, or on another drive,
 * goes under `outside/`, by its absolute path without the drive's colon.
 */
export function toOutputBase(file: string, folders: { readonly repo: string; readonly out: string } = { repo: findRepoRoot(), out: findOutDir() }): string {
    const inRepo = relative(folders.repo, file);
    const isOutside = isAbsolute(inRepo) || /^\.\.([\\/]|$)/.test(inRepo);
    const path = isOutside ? join('outside', resolve(file).replace(/^([A-Za-z]):/, '$1')) : inRepo;
    return join(folders.out, path).replace(/\.png$/, '');
}

/**
 * Converts a path to the form that messages show: relative to the folder
 * that Vitest runs in, with forward slashes. That way, a terminal can open
 * it, and a command that a message suggests runs where Vitest did.
 */
export function toDisplayPath(file: string): string {
    // The folder itself shows as '.', not as nothing.
    return relative(process.cwd(), file).replaceAll('\\', '/') || '.';
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The repository's root for each folder that Vitest has run in. */
const REPO_ROOTS = new Map<string, string>();

/**
 * Returns a path no longer than `room`, if it can: its middle folders give
 * way to `…`, from the start's side, so that its first folder and as much of
 * its end as fits are kept, such as `src/…/visual-tests/hud-view.test.tsx`.
 * A path that is too long even as `…/` and its file name is returned so.
 */
export function shortenPath(path: string, room: number): string {
    if (path.length <= room) return path;
    const parts = path.split('/');
    for (let kept = parts.length - 2; kept >= 1; kept--) {
        const shortened = `${parts[0]}/…/${parts.slice(-kept).join('/')}`;
        if (shortened.length <= room) return shortened;
    }
    return `…/${parts[parts.length - 1]}`;
}
