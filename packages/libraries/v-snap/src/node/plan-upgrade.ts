/**
 * Decides what the `v-snap upgrade-browser` command works on: which of a
 * config's `vsnap` calls, which browser each one draws with now, and which
 * `vsnap-browser.json` will name its new one. It also checks that git can
 * bring back everything that the command could change.
 */

import { existsSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { findCallFor, isInside, type ResolvedCall } from './command-mode.ts';
import { createLayout, type VisualLayout } from './layout.ts';
import { findRepository, toDisplayPath } from './paths.ts';
import { BROWSER_FILE_NAME, findBrowserFile, findProjectBrowser } from './project-browser.ts';
import { findCandidatesOfFiles, listTrackedFiles, listUncommittedFiles, toFileKey } from './references.ts';
import { NEWEST_BROWSER, type SupportedBrowser } from './supported-browsers.ts';
import { describeProblems, findVisualTestFiles } from './test-files.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One `vsnap` call whose images the command draws, and the browser to draw them in. */
export interface UpgradeJob {
    readonly call: ResolvedCall;
    readonly layout: VisualLayout;
    /** The call's visual test files, as absolute paths. */
    readonly files: readonly string[];
    readonly browser: SupportedBrowser;
    /** The path of the `vsnap-browser.json` that names the call's browser, or of the one that the command will write. */
    readonly browserFile: string;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns the calls that the command works on when it runs in a folder: those
 * whose roots are in the folder. If there aren't any, it's the call whose root
 * holds the folder. Calls that share a `vsnap-browser.json` with one of these
 * are included, since they move to the new browser together. A call in another
 * git repository is left out, since its images are committed there.
 */
export function selectCalls(calls: readonly ResolvedCall[], folder: string): ResolvedCall[] {
    const repository = toOptionalKey(findRepository(folder));
    const own = calls.filter((call) => toOptionalKey(findRepository(call.root)) === repository);
    const inside = own.filter((call) => isInFolder(folder, call.root));
    const around = findCallFor(folder, own);
    const selected = inside.length > 0 || around === undefined ? inside : [around];
    const shared = new Set(selected.map((call) => toOptionalKey(findBrowserFile(call.root))));
    shared.delete(undefined);
    return own.filter((call) => selected.includes(call) || shared.has(toOptionalKey(findBrowserFile(call.root))));
}

/**
 * Returns a job for each call that has reference images. It throws if none
 * has. If a project doesn't have a `vsnap-browser.json` yet, the new one goes
 * in its root. Several such projects share one in the folder that the command
 * runs in, which holds them all.
 */
export function planUpgrade(calls: readonly ResolvedCall[], folder: string): UpgradeJob[] {
    const jobs = calls.flatMap((call) => {
        const layout = createLayout(call);
        const found = findVisualTestFiles(layout);
        if (found.problems.length > 0) throw new Error(describeProblems(found.problems));
        const files = found.files.map((file) => resolve(call.root, file));
        const { browser, source, file } = findProjectBrowser({ root: call.root, listReferences: () => findCandidatesOfFiles(layout, files, []) });
        if (source === 'override') throw new Error("The command can't run while VSNAP_BROWSER is set, since it hides the browser that the project uses.");
        return files.length === 0 || source === 'newest' ? [] : [{ call, layout, files, browser, browserFile: file, isNewFile: source === 'default' }];
    });
    if (jobs.length === 0) {
        throw new Error(`There aren't any reference images to upgrade yet. The visual tests will use the newest browser, Chrome ${NEWEST_BROWSER.version}, from their first run.`);
    }
    const isShared = jobs.filter((job) => job.isNewFile).length > 1;
    return jobs.map(({ isNewFile, ...job }) => ({ ...job, browserFile: isNewFile && isShared ? join(folder, BROWSER_FILE_NAME) : job.browserFile }));
}

/**
 * Throws unless git can bring back every file that the command could change:
 * the jobs' references, and each `vsnap-browser.json` that they have. Each one
 * has to be committed, with no changes since.
 */
export function checkCommitted(jobs: readonly UpgradeJob[], folder: string): void {
    const repository = findRepository(folder);
    const tracked = repository === undefined ? undefined : listTrackedFiles(repository);
    if (repository === undefined || tracked === undefined) {
        throw new Error(`The command changes reference images, so it only runs where git can bring them back, and git doesn't track ${toDisplayPath(folder)}.`);
    }
    const uncommitted = listUncommittedFiles(repository);
    const files = [...jobs.flatMap((job) => findCandidatesOfFiles(job.layout, job.files, [])), ...jobs.map((job) => job.browserFile).filter((file) => existsSync(file))];
    const unsafe = [...new Set(files)].filter((file) => uncommitted.has(toFileKey(file)) || !tracked.has(toFileKey(file)));
    if (unsafe.length === 0) return;
    const shown = unsafe.slice(0, MAX_SHOWN).map((file) => `  ${relative(folder, file).replaceAll('\\', '/')}`);
    if (unsafe.length > shown.length) shown.push(`  and ${unsafe.length - shown.length} more`);
    throw new Error(["The command changes reference images, so commit them first. Then git can bring them back. These have changes that aren't committed:", ...shown].join('\n'));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The most files that an error lists. */
const MAX_SHOWN = 10;

/** Returns whether a path is a folder, or is inside it. */
function isInFolder(folder: string, path: string): boolean {
    return toFileKey(folder) === toFileKey(path) || isInside(folder, path);
}

function toOptionalKey(path: string | undefined): string | undefined {
    return path === undefined ? undefined : toFileKey(path);
}
