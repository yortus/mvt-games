import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Every workspace that the lockfile names is a folder this repo tracks.
// A proprietary game is a clone of a private repo of its own, at
// packages/games/<id>/, which git ignores here. It resolves its packages from
// this repo's node_modules, so it must never become a workspace. If the root
// package.json's `workspaces` ever matched it again, `npm install` would
// write its name and path into package-lock.json without a word. Committed,
// that lockfile would publish the game's name, and break `npm ci` for every
// clone that doesn't have the game. This check fails as soon as the lockfile
// names a folder that git doesn't track, so the mistake shows before it's
// committed.
describe('the lockfile', () => {
    it('names only workspaces that git tracks', () => {
        const folders = workspaceFolders();
        const tracked = new Set(
            execFileSync('git', ['ls-files', '--', ...folders.map((folder) => `${folder}/package.json`)], { cwd: ROOT, encoding: 'utf8' })
                .split('\n')
                .filter((line) => line !== '')
                .map((file) => file.slice(0, -'/package.json'.length)),
        );
        const untracked = folders.filter((folder) => !tracked.has(folder));
        expect(untracked, 'the lockfile names workspaces that git does not track. Narrow `workspaces` in the root package.json, and run npm install').toEqual([]);
        // The game kit is one of them, so the check is reading the lockfile it means to
        expect(folders).toContain('packages/games/game-kit');
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const ROOT = resolve(import.meta.dirname, '..', '..', '..');

/** The folders of the workspaces that the root lockfile lists, from the repo's root. */
function workspaceFolders(): string[] {
    const lock = JSON.parse(readFileSync(resolve(ROOT, 'package-lock.json'), 'utf8')) as { packages: Record<string, unknown> };
    // A workspace's own entry is keyed by its folder. Installed packages are keyed by a path through node_modules
    return Object.keys(lock.packages).filter((key) => key !== '' && !key.split('/').includes('node_modules'));
}
