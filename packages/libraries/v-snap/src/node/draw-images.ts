/**
 * Draws every image of some projects for the `v-snap upgrade-browser`
 * command, each project in a browser that the command chooses. It keeps each
 * image that differs from what it's compared with, and doesn't write any
 * references.
 */

import type { BrowserCommand, TestCase, TestModule } from 'vitest/node';
import { toImageName } from '../image-name.ts';
import type { VisualChangeLabels, VisualImageId, VisualImagePayload, VisualScope, VisualSession, VisualVerdict } from '../protocol.ts';
import type { ResolvedCall } from './command-mode.ts';
import { createRunState, createVisualCommands, decodeLabels } from './commands.ts';
import { createUpgradeProject } from './config.ts';
import { resolveReferencePath } from './layout.ts';
import { listModuleErrors, openVitest } from './open-vitest.ts';
import type { UpgradeJob } from './plan-upgrade.ts';
import { decodeSentImage, encodePng } from './png.ts';
import type { ProjectBrowser } from './project-browser.ts';
import { toFileKey } from './references.ts';
import type { ChangeLabels } from './save-change-sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a run drew. */
export interface ImageRun {
    /** The config that the run used. */
    readonly config: string;
    readonly jobs: readonly UpgradeJob[];
    readonly tests: readonly ImageTest[];
    /** The errors that belong to no test, such as one from a file's imports. */
    readonly errors: readonly string[];
}

/** A test of a run, with its image. */
export interface ImageTest {
    readonly name: string;
    /** The test file, as an absolute path. */
    readonly file: string;
    /** The name of the test's image, and the path of its reference, whether or not it exists. If the test's name can't be an image's, they're undefined. */
    readonly image: string | undefined;
    readonly reference: string | undefined;
    readonly state: 'passed' | 'failed' | 'skipped';
    /** What the test's image was judged to be. If the test didn't get as far as its image, it's undefined. */
    readonly outcome: VisualVerdict['outcome'] | undefined;
    /** The image, if it differs from what it was compared with. */
    readonly drawn: DrawnImage | undefined;
    /** Why the test failed. */
    readonly error: string | undefined;
}

/** An image that differs from what it was compared with. */
export interface DrawnImage {
    readonly hash: string;
    /** The image as a reference file, which records what drew it. A run can draw many, so they are kept compressed. */
    readonly png: Uint8Array;
    readonly verdict: VisualVerdict;
    readonly labels: ChangeLabels;
}

/** The hashes of the images that a run compares its own with, by their names, for each test file, by its file key. */
export type EarlierHashes = ReadonlyMap<string, Readonly<Record<string, string>>>;

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DrawImagesOptions {
    /** The configs to try, in order, as absolute paths. */
    readonly configs: readonly string[];
    /** Chooses which of a config's calls to draw. If it returns none, the next config is tried. */
    readonly selectCalls: (calls: readonly ResolvedCall[]) => readonly ResolvedCall[];
    /** Returns what to draw, from the chosen calls. It may throw, which stops the command. */
    readonly createJobs: (calls: readonly ResolvedCall[]) => readonly UpgradeJob[];
    /**
     * The images to compare the run's with. An image that isn't among them is
     * compared with its reference, as in a run of the tests. One that is among
     * them passes its test, however much it differs.
     */
    readonly earlier?: EarlierHashes;
    /** The start of the error for when no config has a call that suits. */
    readonly notFound: string;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Draws every image of the jobs. It throws if the run can't draw at all, such as when the browser fails its checks. */
export async function drawImages(options: DrawImagesOptions): Promise<ImageRun> {
    const drawn = new Map<string, DrawnImage>();
    const stops: string[] = [];
    let jobs: readonly UpgradeJob[] = [];
    const { vitest, chosen, errorStream } = await openVitest({
        configs: options.configs,
        choose: (calls, config) => {
            const selected = options.selectCalls(calls);
            return selected.length === 0 ? undefined : { config, selected };
        },
        createProjects: ({ selected }) => {
            jobs = options.createJobs(selected);
            return jobs.map((job) => createUpgradeProject({ call: job.call, files: job.files, findBrowser: () => toProjectBrowser(job), commands: createDrawCommands({ job, drawn, stops, earlier: options.earlier }) }));
        },
        reporters: [{}],
        update: 'none',
        notFound: options.notFound,
    });
    try {
        const { testModules, unhandledErrors } = await vitest.start();
        if (stops.length > 0) throw new Error(stops[0]);
        const describe = (error: unknown, module?: TestModule): string => errorStream.capture(() => vitest.logger.printError(error, { project: module?.project }));
        const jobsByFile = new Map(jobs.flatMap((job) => job.files.map((file) => [toFileKey(file), job])));
        const finished = new Set(testModules.map((module) => toFileKey(module.moduleId)));
        return {
            config: chosen.config,
            jobs,
            tests: testModules.flatMap((module) => {
                const job = jobsByFile.get(toFileKey(module.moduleId));
                return job === undefined ? [] : [...module.children.allTests()].map((test) => readTest(test, { module, job, drawn, describe }));
            }),
            errors: [
                ...testModules.flatMap((module) => listModuleErrors(module).map((error) => describe(error, module))),
                ...unhandledErrors.map((error) => describe(error)),
                ...jobs.flatMap((job) => job.files).filter((file) => !finished.has(toFileKey(file))).map((file) => `${file} didn't run.`),
            ],
        };
    }
    finally {
        await vitest.close();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the visual tests' own commands, changed to keep each image that differs, and to compare with earlier images if there are any. */
function createDrawCommands(options: { readonly job: UpgradeJob; readonly drawn: Map<string, DrawnImage>; readonly stops: string[]; readonly earlier: EarlierHashes | undefined }) {
    const { job, drawn, stops } = options;
    const state = createRunState();
    const commands = createVisualCommands({ layout: job.layout, state, findBrowser: () => toProjectBrowser(job) });
    /** The images whose labels haven't come yet, by the file keys of their references. */
    const unlabelled = new Map<string, Omit<DrawnImage, 'labels'>>();

    const openVisualSession: BrowserCommand<[VisualScope]> = (ctx, scope): VisualSession => {
        const session = commands.openVisualSession(ctx, scope) as VisualSession;
        if (scope.isCalibration === true) return session;
        return { ...session, hashes: { ...session.hashes, ...findEarlier(ctx.testPath) } };
    };

    const judgeVisualMismatch: BrowserCommand<[VisualImagePayload]> = (ctx, payload): VisualVerdict => {
        const isEarlier = payload.isCalibration !== true && findEarlier(ctx.testPath)?.[payload.name] !== undefined;
        const verdict = isEarlier ? { outcome: 'updated', referenceFile: payload.name } as const : commands.judgeVisualMismatch(ctx, payload) as VisualVerdict;
        if (payload.isCalibration === true || ctx.testPath === undefined) return verdict;
        if (state.shaderCompiler === undefined) throw new Error('v-snap drew an image before its environment check. This is a bug in v-snap.');
        unlabelled.set(toFileKey(resolveReferencePath(job.layout, ctx.testPath, payload.name)), {
            hash: payload.hash,
            png: encodePng(decodeSentImage(payload), { drawnBy: { shaderCompiler: state.shaderCompiler, browser: job.browser.version } }),
            verdict,
        });
        // The failure's message would otherwise suggest the command that is running.
        return { ...verdict, browsers: undefined, needsLabels: true };
    };

    const labelVisualChange: BrowserCommand<[VisualImageId, VisualChangeLabels]> = (ctx, id, labels) => {
        const key = ctx.testPath === undefined ? '' : toFileKey(resolveReferencePath(job.layout, ctx.testPath, id.name));
        const image = unlabelled.get(key);
        if (image !== undefined) drawn.set(key, { ...image, labels: decodeLabels(labels) });
        unlabelled.delete(key);
    };

    const abortVisualRun: BrowserCommand<[string]> = (ctx, message) => {
        stops.push(message);
        // This is not awaited, since the cancellation waits for this command.
        void ctx.project.vitest.cancelCurrentRun('test-failure');
    };

    return { ...commands, openVisualSession, judgeVisualMismatch, labelVisualChange, abortVisualRun };

    function findEarlier(testFile: string | undefined): Readonly<Record<string, string>> | undefined {
        return testFile === undefined ? undefined : options.earlier?.get(toFileKey(testFile));
    }
}

/** Reads what became of a test, once the run is over. */
function readTest(test: TestCase, options: {
    readonly module: TestModule;
    readonly job: UpgradeJob;
    readonly drawn: ReadonlyMap<string, DrawnImage>;
    readonly describe: (error: unknown, module: TestModule) => string;
}): ImageTest {
    const { module, job } = options;
    const { state, errors = [] } = test.result();
    const image = findImageName(test);
    const reference = image === undefined ? undefined : resolveReferencePath(job.layout, module.moduleId, image);
    const outcome = test.meta().vsnap?.result?.outcome;
    // A test that ran again, with `retry`, may have ended with an identical image after one that differed.
    const drawn = outcome === undefined || outcome === 'same' || reference === undefined ? undefined : options.drawn.get(toFileKey(reference));
    return {
        name: test.fullName,
        file: module.moduleId,
        image,
        reference,
        state: state === 'pending' ? 'failed' : state,
        outcome,
        drawn,
        // v-snap's own message says all there is to say about an image. Another error needs its place in the code.
        error: state === 'pending' ? "The test didn't finish." : errors.length === 0 ? undefined : outcome === undefined ? errors.map((error) => options.describe(error, module)).join('\n') : errors[0].message,
    };
}

function findImageName(test: TestCase): string | undefined {
    try {
        return test.meta().vsnap?.image ?? toImageName(test.fullName);
    }
    catch {
        return undefined;
    }
}

function toProjectBrowser(job: UpgradeJob): ProjectBrowser {
    return { browser: job.browser, source: 'file', file: job.browserFile };
}
