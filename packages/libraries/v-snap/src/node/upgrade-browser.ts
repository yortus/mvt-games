/**
 * What the `v-snap upgrade-browser` command does. It moves a project's visual
 * tests to the newest browser that v-snap can draw with.
 *
 * It draws every image twice. First it draws them in the project's current
 * browser, where each one has to match its reference. So the code hasn't
 * changed any image. Then it draws them in the new browser, and any
 * difference between the two comes from the browser alone. It writes to the
 * project only after that, so stopping early leaves the project as it was.
 *
 * A failed test's reference may come from another browser than the
 * project's, such as after a merge of a branch from before an upgrade. The
 * command then draws that image in the browser that drew its reference. If it
 * matches there, the browser caused the change, and the reference is
 * updated.
 */

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { isInside } from './command-mode.ts';
import { compareChanges, type ImageChange } from './compare-changes.ts';
import { listConfigFiles } from './config-files.ts';
import { type DrawnImage, drawImages, type ImageRun, type ImageTest } from './draw-images.ts';
import { toAbsolutePath } from './open-vitest.ts';
import { createOwnFolder } from './picture-folder.ts';
import { checkCommitted, planUpgrade, selectCalls, type UpgradeJob } from './plan-upgrade.ts';
import { encodePng, readPngHash } from './png.ts';
import { writeBrowserFile } from './project-browser.ts';
import { toFileKey } from './references.ts';
import { findSupportedBrowser, NEWEST_BROWSER, type SupportedBrowser } from './supported-browsers.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the command did. */
export type BrowserUpgrade = StoppedUpgrade | CurrentUpgrade | FinishedUpgrade | RepairedReferences;

/** Some images couldn't be drawn, or don't match, so the command changed nothing. */
export interface StoppedUpgrade {
    readonly outcome: 'stopped';
    /** Whether it stopped in the project's current browser, or in the new one. */
    readonly stage: 'current' | 'new';
    /** The versions of Chrome that drew the images. */
    readonly versions: readonly string[];
    readonly failures: readonly UpgradeFailure[];
}

/** The project draws with the newest browser already, and every image matches. */
export interface CurrentUpgrade {
    readonly outcome: 'current';
    readonly version: string;
    readonly imageCount: number;
}

/** The project moved to the newest browser. */
export interface FinishedUpgrade {
    readonly outcome: 'upgraded';
    /** The versions of Chrome that the images were drawn with before. */
    readonly from: readonly string[];
    readonly to: string;
    readonly identicalCount: number;
    /** The images that changed, largest change first. */
    readonly changes: readonly ImageChange[];
    readonly sheets: readonly string[];
    /** Each `vsnap-browser.json` that the command wrote. */
    readonly browserFiles: readonly string[];
    /** Those of them that are above the config's folder, which projects of other configs may share. */
    readonly outerBrowserFiles: readonly string[];
    /** The names of the skipped tests that have references, which stay as they were. */
    readonly skipped: readonly string[];
}

/** Some tests failed whose references came from another browser. */
export interface RepairedReferences {
    readonly outcome: 'repaired';
    /** The references that the command updated, since the browser had changed their images. */
    readonly changes: readonly ImageChange[];
    readonly sheets: readonly string[];
    /** The tests that still fail. */
    readonly failures: readonly UpgradeFailure[];
    /** The newest version of Chrome, if the project can still move to it. */
    readonly next: string | undefined;
}

export interface UpgradeFailure {
    /** The test's file and its name. If the error belongs to no test, they're undefined. */
    readonly file: string | undefined;
    readonly test: string | undefined;
    readonly error: string;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface UpgradeBrowserOptions {
    /** The folder that the command runs in, as an absolute path. It works on the visual tests in it. */
    readonly folder: string;
    /** The Vitest config to use, in place of the one that the command finds. */
    readonly config?: string;
    /** Called with a line of text as each step starts, since a step can take minutes. */
    readonly onStep: (text: string) => void;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Moves a folder's visual tests to the newest browser, and returns what it
 * did. It throws if it can't draw the images at all. It changes the folder
 * that the process runs in to the one that holds the config, where Vitest
 * expects to run.
 */
export async function upgradeBrowser(options: UpgradeBrowserOptions): Promise<BrowserUpgrade> {
    const { folder, onStep } = options;
    const current = await drawImages({
        configs: options.config === undefined ? listConfigFiles(join(folder, 'any')) : [toAbsolutePath(options.config)],
        selectCalls: (calls) => selectCalls(calls, folder),
        createJobs: (calls) => {
            const jobs = planUpgrade(calls, folder);
            checkCommitted(jobs, folder);
            onStep(`Drawing every image in Chrome ${listVersions(jobs).join(' and ')}, to compare each with its reference...`);
            return jobs;
        },
        notFound: `v-snap couldn't find a config with visual tests for ${folder}.\nRun the command in the folder that holds the config, or name the config with --config.`,
    });
    const failed = current.tests.filter((test) => test.state === 'failed');
    if (failed.some((test) => findOtherBrowser(test) !== undefined)) return repairReferences({ ...options, run: current, failed });
    if (failed.length > 0 || current.errors.length > 0) return { outcome: 'stopped', stage: 'current', versions: listVersions(current.jobs), failures: listFailures(current) };

    const jobs = current.jobs.filter((job) => job.browser !== NEWEST_BROWSER);
    // A test that is declared with `fails` passes, though its image doesn't match, so it has no part in the upgrade.
    const matching = current.tests.filter((test) => test.state === 'passed' && test.outcome !== undefined && PASSING.has(test.outcome));
    if (jobs.length === 0) return { outcome: 'current', version: NEWEST_BROWSER.version, imageCount: matching.length };

    onStep(`Every image matches. Drawing them again in Chrome ${NEWEST_BROWSER.version}...`);
    const earlier = new Map<string, Record<string, string>>();
    const currentTests = new Map<string, ImageTest>();
    for (const test of matching) {
        const hash = test.drawn?.hash ?? readPngHash(test.reference!);
        if (hash === undefined) continue;
        const key = toFileKey(test.file);
        earlier.set(key, { ...earlier.get(key), [test.image!]: hash });
        currentTests.set(toFileKey(test.reference!), test);
    }
    const next = await redraw(current, jobs.map((job) => ({ ...job, browser: NEWEST_BROWSER })), earlier);
    if (next.errors.length > 0 || next.tests.some((test) => test.state === 'failed')) {
        return { outcome: 'stopped', stage: 'new', versions: [NEWEST_BROWSER.version], failures: listFailures(next) };
    }
    const drawn = next.tests.filter((test) => test.reference !== undefined && currentTests.has(toFileKey(test.reference)));
    // On another machine than drew the references, an image can differ from its reference in the current browser, and match it in the new one.
    const changed = drawn.filter((test) => test.drawn !== undefined && test.drawn.hash !== readPngHash(test.reference!));
    // The project may have changed while the images were drawn.
    checkCommitted(jobs, folder);
    const saved = saveChanges(changed.map((test) => ({
        reference: test.reference!,
        before: currentTests.get(toFileKey(test.reference!))!.drawn?.png,
        after: test.drawn!,
    })), findSheetRoot(jobs, folder));
    const browserFiles = [...new Map(jobs.map((job) => [toFileKey(job.browserFile), job.browserFile])).values()];
    for (const file of browserFiles) writeBrowserFile(file, NEWEST_BROWSER);
    return {
        outcome: 'upgraded',
        from: listVersions(jobs),
        to: NEWEST_BROWSER.version,
        identicalCount: drawn.length - changed.length,
        ...saved,
        browserFiles,
        outerBrowserFiles: browserFiles.filter((file) => isInside(dirname(file), dirname(current.config))),
        skipped: next.tests.filter((test) => test.state === 'skipped' && test.reference !== undefined && readPngHash(test.reference) !== undefined).map((test) => test.name),
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The outcomes of an image that passes its test in a run that doesn't write references. */
const PASSING: ReadonlySet<string> = new Set(['same', 'within-tolerance']);

/**
 * Updates the references of the failed tests whose images match in the
 * browser that drew the reference, and leaves the others. It writes the
 * images that the project's own browser drew.
 */
async function repairReferences(options: UpgradeBrowserOptions & { readonly run: ImageRun; readonly failed: readonly ImageTest[] }): Promise<RepairedReferences> {
    const { folder, run, onStep } = options;
    const others = new Map<SupportedBrowser, ImageTest[]>();
    for (const test of options.failed) {
        const browser = findOtherBrowser(test);
        if (browser !== undefined) others.set(browser, [...others.get(browser) ?? [], test]);
    }
    const explained: ImageTest[] = [];
    for (const [browser, tests] of others) {
        onStep(`Drawing ${count(tests.length, 'image')} that ${tests.length === 1 ? "doesn't match its reference" : "don't match their references"} in Chrome ${browser.version}, which drew ${tests.length === 1 ? 'the reference' : 'the references'}...`);
        const files = new Set(tests.map((test) => toFileKey(test.file)));
        const jobs = run.jobs.map((job) => ({ ...job, browser, files: job.files.filter((file) => files.has(toFileKey(file))) })).filter((job) => job.files.length > 0);
        const redrawn = await redraw(run, jobs);
        const matching = new Set(redrawn.tests.filter((test) => test.outcome !== undefined && PASSING.has(test.outcome)).map((test) => toFileKey(test.reference!)));
        explained.push(...tests.filter((test) => matching.has(toFileKey(test.reference!))));
    }
    checkCommitted(run.jobs, folder);
    const saved = saveChanges(explained.map((test) => ({ reference: test.reference!, before: undefined, after: test.drawn! })), findSheetRoot(run.jobs, folder));
    return {
        outcome: 'repaired',
        ...saved,
        failures: listFailures(run).filter((failure) => !explained.some((test) => test.file === failure.file && test.name === failure.test)),
        next: run.jobs.every((job) => job.browser === NEWEST_BROWSER) ? undefined : NEWEST_BROWSER.version,
    };
}

/** Draws the images of some jobs, with the config of an earlier run. */
function redraw(run: ImageRun, jobs: readonly UpgradeJob[], earlier?: ReadonlyMap<string, Readonly<Record<string, string>>>): Promise<ImageRun> {
    return drawImages({ configs: [run.config], selectCalls: (calls) => calls, createJobs: () => jobs, earlier, notFound: `v-snap couldn't load ${run.config} again.` });
}

/** Writes each changed image as its reference, and saves sheets of the changes in place of any earlier ones. */
function saveChanges(changed: readonly { readonly reference: string; readonly before: Uint8Array | undefined; readonly after: DrawnImage }[], root: string): { readonly changes: readonly ImageChange[]; readonly sheets: readonly string[] } {
    const { changes, sheets } = compareChanges(changed.map(({ reference, before, after }) => ({
        reference,
        before: before ?? readFileSync(reference),
        after: after.png,
        labels: after.labels,
    })));
    const dir = join(createOwnFolder(root), 'upgrade');
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir);
    const files = sheets.map((sheet, i) => {
        const file = join(dir, i === 0 ? 'sheet.png' : `sheet-${i + 1}.png`);
        writeFileSync(file, encodePng(sheet));
        return file;
    });
    for (const { reference, after } of changed) writeFileSync(reference, after.png);
    return { changes, sheets: files };
}

/** Returns the folder whose `.vsnap/` gets the sheets: the project's root, or for several projects, the folder that the command runs in. */
function findSheetRoot(jobs: readonly UpgradeJob[], folder: string): string {
    return jobs.length === 1 ? jobs[0].call.root : folder;
}

/** Returns the browser that drew a failed test's reference, if it's another one than drew the test's image, and v-snap can still draw with it. */
function findOtherBrowser(test: ImageTest): SupportedBrowser | undefined {
    const version = test.drawn?.verdict.browsers?.reference;
    return version === undefined ? undefined : findSupportedBrowser(version);
}

function listFailures(run: ImageRun): UpgradeFailure[] {
    return [
        ...run.errors.map((error) => ({ file: undefined, test: undefined, error })),
        ...run.tests.filter((test) => test.state === 'failed').map((test) => ({ file: test.file, test: test.name, error: test.error ?? 'It failed without an error.' })),
    ];
}

function listVersions(jobs: readonly UpgradeJob[]): string[] {
    return [...new Set(jobs.map((job) => job.browser.version))];
}

function count(n: number, noun: string): string {
    return `${n} ${noun}${n === 1 ? '' : 's'}`;
}
