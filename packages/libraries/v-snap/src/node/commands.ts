/**
 * The visual tests' browser commands. A browser command runs in Node, and
 * the test page calls it (the page's side is in `src/browser/judge.ts`).
 * These commands read and write reference images. They compare an actual
 * image whose hash does not match its reference's hash, and they check the
 * environment.
 *
 * Where a test file's references live is set by the project's layout
 * (`src/node/layout.ts`). By default, they are beside it, in
 * `<test file's stem>.<image name>.png`. The calibration set is a set of
 * small images that checks this machine draws like the reference
 * environment. Its references live in this package, in
 * `src/browser/calibration-images/`. When an actual image
 * fails, its pixels and its diff are written to `.vitest/vsnap/` at the
 * repository's root, in the same directory layout as the repository.
 *
 * The run's mode follows Vitest's rule for snapshots: `new` by default,
 * which writes the reference of a new image, `compare` in CI, which writes
 * none, and `update` with `-u`, which rewrites each changed one. This
 * package's own maintainers set `VSNAP_MODE=calibration` to rewrite the
 * calibration set (`npm run test:visual:calibration -w v-snap`).
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { BrowserCommand, BrowserCommandContext } from 'vitest/node';
import type { UpgradeCheck, VisualChangeLabels, VisualEnvironment, VisualEnvironmentCheck, VisualImageId, VisualImagePayload, VisualMode, VisualScope, VisualSession, VisualVerdict } from '../protocol.ts';
import { compareImages } from './compare.ts';
import { CALIBRATION_DIR, findCheckCacheFile, toDisplayPath, toOutputBase } from './paths.ts';
import { matchReferenceName, type ReferencePattern, resolveReferencePath, resolveReferencePattern, type VisualLayout } from './layout.ts';
import { decodePng, decodeSentImage, type DrawnBy, encodePng, hashImage, isLfsPointer, type RgbaImage, readPngBrowser, readPngHash, readPngShaderCompiler } from './png.ts';
import { findPlaywright } from './find-playwright.ts';
import { type ProjectBrowser, writeBrowserFile } from './project-browser.ts';
import { checkReferences, toFileKey } from './references.ts';
import type { ChangeLabels, RecordedChange } from './save-change-sheets.ts';
import { DEFAULT_BROWSER_VERSION } from './supported-browsers.ts';
import { createUpgradeChecker, type UpgradeChecker } from './upgrade-checker.ts';
import { DEFAULT_SHADER_COMPILER, findShaderCompiler, toShaderCompilerName } from '../shared/index.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What one visual config's commands learn during a run, which its reporter
 * reads at the end: whether the calibration set matched, and the calibration
 * references that actual images were compared with. The actual calibration
 * images are produced while the page is set up, not by tests, so the
 * commands record them here for the reporter. The commands also keep the shader compiler that the
 * environment check found.
 */
export interface VisualRunState {
    isCalibrated: boolean;
    readonly calibrationReferences: Set<string>;
    /** The shader compiler that this machine's SwiftShader uses, which the environment check records before any image is judged. */
    shaderCompiler: string | undefined;
    /** Whether the run wrote the project's `vsnap-browser.json`, with its first reference. */
    hasWrittenBrowserFile: boolean;
    /** Tells whether the last browser upgrade checked a reference. The run creates it when a test first needs it, since it asks git. */
    upgradeChecker: UpgradeChecker | undefined;
    /** The images that changed, by the file keys of their references, for the sheets that the reporter makes. Those of tests that passed on a retry are here too. */
    readonly changes: Map<string, RecordedChange>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a run's state, which a config's commands and reporter share. */
export function createRunState(): VisualRunState {
    return { isCalibrated: false, calibrationReferences: new Set(), shaderCompiler: undefined, hasWrittenBrowserFile: false, upgradeChecker: undefined, changes: new Map() };
}

/** Creates the browser commands for a project with this layout. */
export function createVisualCommands(options: {
    readonly layout: VisualLayout;
    readonly state: VisualRunState;
    /** Returns the browser that the project draws with. */
    readonly findBrowser: () => ProjectBrowser;
}) {
    const { layout, state, findBrowser } = options;

    const openVisualSession: BrowserCommand<[VisualScope]> = (ctx, scope): VisualSession => {
        const pattern = resolvePattern(ctx, scope);
        const mode = findMode(ctx);
        const hashes: Record<string, string> = {};
        const files = new Map<string, string>();
        if (existsSync(pattern.dir)) {
            for (const file of readdirSync(pattern.dir)) {
                const name = matchReferenceName(pattern, file);
                if (name === undefined) continue;
                const hash = readPngHash(join(pattern.dir, file));
                if (hash !== undefined) hashes[name] = hash;
                files.set(join(pattern.dir, file), name);
            }
        }
        // No hash that its pixels don't match is trusted, so that each such
        // reference is judged: its test fails, or a run that rewrites
        // references rewrites it. The checks are cached by each file's size
        // and time, so a reference is decoded again only once it changes.
        if (scope.isCalibration !== true) {
            for (const [file, problem] of checkReferences([...files.keys()], findCheckCacheFile())) {
                if (problem !== undefined) delete hashes[files.get(file) ?? ''];
            }
        }
        return { mode, hashes, isCalibrated: scope.isCalibration === true && state.isCalibrated };
    };

    const recordVisualCalibration: BrowserCommand<[readonly string[]]> = (_ctx, names) => {
        state.isCalibrated = true;
        for (const name of names) state.calibrationReferences.add(join(findCalibrationDir(), `${name}.png`));
    };

    const judgeVisualMismatch: BrowserCommand<[VisualImagePayload]> = (ctx, payload): VisualVerdict => {
        const actual = decodeSentImage(payload);
        const file = resolveFile(ctx, payload);
        const chosen = findBrowser();
        const drawnBy = { shaderCompiler: findRunShaderCompiler(state), browser: chosen.browser.version };
        const found: RecordedChange[] = [];
        const verdict = judge({
            file,
            id: payload,
            actual,
            mode: findMode(ctx),
            drawnBy,
            findUpgradeCheck: (reference) => findUpgradeCheck(ctx, reference),
            testFile: ctx.testPath,
            recordChange: (change) => found.push({ ...change, reference: file, labels: undefined }),
        });
        // A project's first reference settles which browser it draws with.
        if (chosen.source === 'newest' && payload.isCalibration !== true && verdict.outcome === 'added' && !existsSync(chosen.file)) {
            writeBrowserFile(chosen.file, chosen.browser);
            state.hasWrittenBrowserFile = true;
        }
        if (found.length === 0 || payload.isCalibration === true) return verdict;
        // A test that repeats may update its reference twice, so the first one that was replaced is kept.
        const earlier = state.changes.get(toFileKey(file));
        state.changes.set(toFileKey(file), { ...found[0], replaced: earlier?.replaced ?? found[0].replaced });
        return { ...verdict, needsLabels: true };
    };

    const labelVisualChange: BrowserCommand<[VisualImageId, VisualChangeLabels]> = (ctx, id, labels) => {
        const change = state.changes.get(toFileKey(resolveFile(ctx, id)));
        if (change !== undefined) change.labels = decodeLabels(labels);
    };

    /** Returns whether the project's last browser upgrade checked a reference. */
    function findUpgradeCheck(ctx: BrowserCommandContext, reference: string): UpgradeCheck {
        const { vitest } = ctx.project;
        const { configFile } = vitest.vite.config;
        state.upgradeChecker ??= createUpgradeChecker({ browserFile: findBrowser().file, configDir: configFile === undefined ? vitest.config.root : dirname(configFile) });
        return state.upgradeChecker(reference);
    }

    /** Returns the folder of the calibration references that the project's browser must match. */
    function findCalibrationDir(): string {
        return join(CALIBRATION_DIR, findBrowser().browser.calibration);
    }

    /** Returns the folder and file-name pattern of the references in scope. */
    function resolvePattern(ctx: BrowserCommandContext, scope: VisualScope): ReferencePattern {
        if (scope.isCalibration === true) return { dir: findCalibrationDir(), prefix: '', suffix: '.png' };
        return resolveReferencePattern(layout, findTestPath(ctx));
    }

    /** Returns the path of an image's reference. */
    function resolveFile(ctx: BrowserCommandContext, id: VisualImageId): string {
        if (id.isCalibration === true) return join(findCalibrationDir(), `${id.name}.png`);
        return resolveReferencePath(layout, findTestPath(ctx), id.name);
    }

    const checkVisualEnvironment: BrowserCommand<[VisualEnvironment]> = (_ctx, environment): VisualEnvironmentCheck => {
        state.shaderCompiler = findShaderCompiler(environment.webglRenderer);
        const facts: EnvironmentFacts = {
            browser: environment.browser,
            webgl: environment.webglRenderer.includes('SwiftShader') ? 'SwiftShader' : environment.webglRenderer,
            locale: environment.locale,
            timeZone: environment.timeZone,
            devicePixelRatio: environment.devicePixelRatio,
        };
        const { version } = findBrowser().browser;
        const expected: EnvironmentFacts = { browser: `HeadlessChrome/${version}`, ...PAGE_FACTS };
        const problems: string[] = [];
        for (const key of Object.keys(expected) as (keyof EnvironmentFacts)[]) {
            if (expected[key] !== facts[key]) problems.push(`${key} is ${JSON.stringify(facts[key])}, but the reference environment's is ${JSON.stringify(expected[key])}`);
        }
        const playwright = findPlaywright();
        return { problems, drawsWith: `v-snap chose Chrome ${version}, and started it with Playwright ${playwright.version} from ${toDisplayPath(playwright.dir)}.` };
    };

    return { openVisualSession, judgeVisualMismatch, labelVisualChange, checkVisualEnvironment, recordVisualCalibration, abortVisualRun };
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the labels that the page sent for an image that changed, as images. */
export function decodeLabels(labels: VisualChangeLabels): ChangeLabels {
    return { before: decodeSentImage(labels.before), after: decodeSentImage(labels.after), changed: decodeSentImage(labels.changed) };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the run's mode, from Vitest's update flag and the environment variable. */
function findMode(ctx: { readonly project: { readonly vitest: { readonly config: { readonly snapshotOptions: { readonly updateSnapshot: string } } } } }): VisualMode {
    if (process.env.VSNAP_MODE === 'calibration') return 'calibration';
    // Reference images follow Vitest's rule for snapshots. A new one is
    // written by default, but not in CI, and -u rewrites every changed one.
    const update = ctx.project.vitest.config.snapshotOptions.updateSnapshot;
    return update === 'all' ? 'update' : update === 'new' ? 'new' : 'compare';
}

const abortVisualRun: BrowserCommand<[string]> = (ctx, message) => {
    console.error(`\n${message}\n`);
    // This is not awaited. The cancellation waits for the running file to
    // finish, and the running file is waiting for this command.
    void ctx.project.vitest.cancelCurrentRun('test-failure');
};

/** The facts about the browser and its page that the run checks. */
interface EnvironmentFacts {
    readonly browser: string;
    readonly webgl: string;
    readonly locale: string;
    readonly timeZone: string;
    readonly devicePixelRatio: number;
}

/** What every page must report, whichever browser draws it. The browser's switches and context set these (see config.ts). */
const PAGE_FACTS = { webgl: 'SwiftShader', locale: 'en-US', timeZone: 'UTC', devicePixelRatio: 1 } as const;

/** Returns the shader compiler that the environment check found. */
function findRunShaderCompiler(state: VisualRunState): string {
    if (state.shaderCompiler === undefined) throw new Error('v-snap judged an image before its environment check found the shader compiler. This is a bug in v-snap.');
    return state.shaderCompiler;
}

function findTestPath(ctx: BrowserCommandContext): string {
    if (ctx.testPath === undefined) throw new Error('A visual test command was called from outside a test file.');
    return ctx.testPath;
}

/**
 * Compares an actual image with its reference, or writes it as the
 * reference. When another shader compiler drew the reference, a pixel may
 * also differ by as much as one sample crossing an edge could change it
 * (see `src/node/compare.ts`). The calibration set allows only the
 * tolerance, since it checks that this machine is the reference
 * environment.
 *
 * `-u` rewrites any change to a reference that this machine's shader
 * compiler drew. It keeps a reference from another shader compiler that
 * the actual image matches closely, and rewrites one that it doesn't. So a
 * reference is rewritten only for a real change, and never flips back and
 * forth between machines. Each reference records the shader compiler that
 * drew it, and one that doesn't counts as Subzero's.
 *
 * Each reference also records its browser, which only explains a failure. An
 * image that is identical in another browser keeps its file, and so the
 * record of the old one. So a failure mentions the browsers only if the last
 * upgrade may not have checked the reference (`upgrade-checker.ts`).
 *
 * A reference whose name differs from the test's image name only in case,
 * after a test was renamed so, is renamed by `-u`, and fails the test
 * otherwise. macOS and Windows would find it under either name, but Linux
 * wouldn't, so a test that passes on one would fail on the other.
 */
function judge(options: {
    readonly file: string;
    readonly id: VisualImageId;
    readonly actual: RgbaImage;
    readonly mode: VisualMode;
    /** What drew the actual image. */
    readonly drawnBy: DrawnBy;
    /** Returns whether the project's last browser upgrade checked a reference. */
    readonly findUpgradeCheck: UpgradeChecker;
    readonly testFile?: string;
    /** Called if the image's pixels or size changed, and its test fails or its reference is updated. */
    readonly recordChange: (change: Omit<RecordedChange, 'reference' | 'labels'>) => void;
}): VisualVerdict {
    const { file, id, actual, mode, drawnBy } = options;
    const { shaderCompiler } = drawnBy;
    const referenceFile = toDisplayPath(file);
    const testFile = options.testFile === undefined ? undefined : toDisplayPath(options.testFile);
    const isUpdate = mode === 'update';
    const twin = id.isCalibration !== true ? findCaseTwin(file) : undefined;
    if (twin !== undefined) {
        if (!isUpdate) return { outcome: 'case', referenceFile, caseFile: toDisplayPath(twin), testFile };
        renameSync(twin, file);
    }
    // A renamed reference is reported as updated, so that the summary shows it.
    const same = twin === undefined ? 'same' : 'updated';
    const hash = hashImage(actual);
    const exists = existsSync(file);
    const isWritable = id.isCalibration === true ? mode === 'calibration' : isUpdate || (mode === 'new' && !exists);
    // The hash is trusted only if the reference's pixels match it. The
    // check is cached by the file's size and time.
    const problem = exists && id.isCalibration !== true ? checkReferences([file], findCheckCacheFile()).get(file) : undefined;
    if (exists && problem === undefined && readPngHash(file) === hash) return { outcome: same, referenceFile };

    let expected: RgbaImage | undefined;
    if (exists) expected = readReference({ file, referenceFile, isWritable, testFile });
    const isSameSize = expected !== undefined && expected.width === actual.width && expected.height === actual.height;
    const referenceShaderCompiler = exists ? (readPngShaderCompiler(file) ?? DEFAULT_SHADER_COMPILER) : shaderCompiler;
    const isAcrossShaderCompilers = id.isCalibration !== true && referenceShaderCompiler !== shaderCompiler;
    const comparison = expected !== undefined && isSameSize ? compareImages({ expected, actual, isAcrossShaderCompilers }) : undefined;
    // The same pixels, in a file that lacks their hash, or whose hash is
    // wrong, such as one that an image optimiser rewrote. A write adds the
    // hash. A local run repairs it, as it writes new references, and so
    // does `-u`. In CI, the test fails, so that the fix is committed.
    if (comparison?.changed === 0) {
        if (problem !== undefined && !isWritable && mode !== 'new') return { outcome: 'unsound', problem, referenceFile, testFile };
        if (isWritable || problem !== undefined) writeFileSync(file, encodePng(actual, { drawnBy }));
        return { outcome: problem === undefined ? same : 'updated', referenceFile };
    }
    if (comparison?.isClose === true && !(isWritable && !isAcrossShaderCompilers)) {
        return { outcome: 'within-tolerance', changed: comparison.changed, maxDelta: comparison.maxDelta, referenceFile };
    }
    if (isWritable) {
        // A reference that can't be read, which -u may replace, has nothing to show.
        if (expected !== undefined) options.recordChange({ replaced: readFileSync(file), actual: file, isAcrossShaderCompilers });
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, encodePng(actual, { drawnBy }));
        return { outcome: exists ? 'updated' : 'added', referenceFile };
    }

    const outBase = toOutputBase(file);
    mkdirSync(dirname(outBase), { recursive: true });
    writeFileSync(`${outBase}.actual.png`, encodePng(actual));
    const actualFile = toDisplayPath(`${outBase}.actual.png`);
    const actualImage = { name: 'actual', path: `${outBase}.actual.png`, width: actual.width, height: actual.height } as const;
    if (expected === undefined) return { outcome: 'new', referenceFile, actualFile, testFile, images: [actualImage] };
    options.recordChange({ replaced: undefined, actual: actualImage.path, isAcrossShaderCompilers });
    const referenceImage = { name: 'reference', path: file, width: expected.width, height: expected.height } as const;
    const referenceBrowser = readPngBrowser(file) ?? DEFAULT_BROWSER_VERSION;
    const browsers = id.isCalibration !== true && referenceBrowser !== drawnBy.browser
        ? { reference: referenceBrowser, image: drawnBy.browser, upgradeCheck: options.findUpgradeCheck(file) }
        : undefined;
    if (comparison === undefined) {
        return { outcome: 'size', browsers, referenceSize: `${expected.width}x${expected.height}`, referenceFile, actualFile, testFile, images: [referenceImage, actualImage] };
    }
    writeFileSync(`${outBase}.diff.png`, encodePng(comparison.diff));
    const diffImage = { name: 'diff', path: `${outBase}.diff.png`, width: actual.width, height: actual.height } as const;
    return {
        images: [referenceImage, actualImage, diffImage],
        outcome: 'differs',
        changed: comparison.exceeded,
        maxDelta: comparison.maxDelta,
        excused: isAcrossShaderCompilers ? comparison.excused : undefined,
        shaderCompilers: isAcrossShaderCompilers ? { reference: toShaderCompilerName(referenceShaderCompiler), image: toShaderCompilerName(shaderCompiler) } : undefined,
        browsers,
        changedRect: comparison.changedRect,
        referenceFile,
        actualFile,
        diffFile: toDisplayPath(`${outBase}.diff.png`),
        testFile,
    };
}

/**
 * Returns the reference image in a file whose name differs from the path's
 * only in case, as an absolute path, if there is one and no file has the
 * path's own name. Only a file that carries a pixel hash counts, so that a
 * PNG that v-snap didn't write is never renamed.
 */
function findCaseTwin(file: string): string | undefined {
    const dir = dirname(file);
    if (!existsSync(dir)) return undefined;
    const name = basename(file);
    const lower = name.toLowerCase();
    let twin: string | undefined;
    for (const entry of readdirSync(dir)) {
        if (entry === name) return undefined;
        if (entry.toLowerCase() === lower) twin = entry;
    }
    return twin === undefined || readPngHash(join(dir, twin)) === undefined ? undefined : join(dir, twin);
}

/**
 * Returns a reference's pixels. A file that can't be decoded throws an error
 * that says what to do, unless the run may rewrite it, when it returns
 * undefined, so that the actual image replaces it. A Git LFS pointer always
 * throws, since the image it stands for is in Git LFS, not missing.
 */
function readReference(options: { readonly file: string; readonly referenceFile: string; readonly isWritable: boolean; readonly testFile: string | undefined }): RgbaImage | undefined {
    const bytes = readFileSync(options.file);
    if (isLfsPointer(bytes)) {
        throw new Error(
            `The reference image ${options.referenceFile} is a Git LFS pointer, not an image, so this checkout doesn't have the images that Git LFS stores. `
            + 'Run git lfs pull, or check out with Git LFS, such as with lfs: true in actions/checkout.',
        );
    }
    try {
        return decodePng(bytes);
    }
    catch (error) {
        if (options.isWritable) return undefined;
        const update = options.testFile === undefined ? 'Vitest with -u' : `npx vitest run ${options.testFile} -u`;
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`The reference image ${options.referenceFile} is not a PNG that can be read (${reason}). Run ${update} to rewrite it from its test.`);
    }
}
