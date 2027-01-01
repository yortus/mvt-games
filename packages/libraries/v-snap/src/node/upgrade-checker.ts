/**
 * Finds whether the project's last browser upgrade checked a reference.
 *
 * A reference records the browser that drew it, and keeps that record if an
 * upgrade finds that the new browser draws the same image. So the record alone
 * can't tell such a reference from one that an older branch brought in later,
 * which the new browser may draw differently. Git can. An upgrade checks every
 * reference, and then the project commits its `vsnap-browser.json`. So a
 * reference that is the same now as in that commit was checked.
 *
 * This only decides what a failure's message says about the browser. The
 * `upgrade-browser` command goes by each reference's record, so it still finds
 * the cause in the rare cases where this is wrong, such as a test that the
 * upgrade skipped.
 */

import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import type { UpgradeCheck } from '../protocol.ts';
import { isInside } from './command-mode.ts';
import { findRepository } from './paths.ts';
import { listTrackedFiles, toFileKey } from './references.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Returns whether the last browser upgrade checked a reference, given its absolute path. */
export type UpgradeChecker = (reference: string) => UpgradeCheck;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a checker for a project's references. It asks git once, so create another for each run. */
export function createUpgradeChecker(options: {
    /** The path of the project's `vsnap-browser.json`. */
    readonly browserFile: string;
    /** The folder that holds the Vitest config. */
    readonly configDir: string;
}): UpgradeChecker {
    const { browserFile, configDir } = options;
    const repository = findRepository(dirname(browserFile));
    if (repository === undefined) return () => 'no-git';
    // Projects of other configs may share the file, and an upgrade checks only its own config's references.
    if (isInside(dirname(browserFile), configDir)) return () => 'unknown';
    const later = listLaterReferences(repository, browserFile);
    const tracked = listTrackedFiles(repository);
    if (later === undefined || tracked === undefined) return () => 'unknown';
    return (reference) => {
        const key = toFileKey(reference);
        return tracked.has(key) && !later.has(key) ? 'checked' : 'unchecked';
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Returns the references that differ from those in the last commit that
 * changed `vsnap-browser.json`, or that it didn't have, as file keys. It
 * returns undefined if git can't say, such as in a clone without that commit,
 * or before the file is committed. Files that git doesn't track aren't among
 * them.
 */
function listLaterReferences(repository: string, browserFile: string): Set<string> | undefined {
    const [commit = '', ...parents] = runGit(repository, ['log', '-1', '--no-show-signature', '--format=%H %P', '--', browserFile])?.trim().split(' ') ?? [];
    if (commit === '') return undefined;
    // In a clone without all of the history, as CI often makes, the oldest commit looks as if it added every file.
    if (parents.length === 0 && runGit(repository, ['rev-parse', '--is-shallow-repository'])?.trim() !== 'false') return undefined;
    const listed = runGit(repository, ['diff', '--name-only', '--no-renames', '--no-relative', '-z', commit, '--', browserFile, '*.png']);
    if (listed === undefined) return undefined;
    const files = new Set(listed.split('\0').filter((path) => path !== '').map((path) => toFileKey(resolve(repository, path))));
    return files.has(toFileKey(browserFile)) ? undefined : files;
}

/** Runs git in a repository, and returns what it prints, or undefined if it fails. */
function runGit(repository: string, args: readonly string[]): string | undefined {
    try {
        return execFileSync('git', args, { cwd: repository, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 256 * 1024 * 1024 });
    }
    catch {
        return undefined;
    }
}
