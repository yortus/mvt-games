/**
 * What the `v-snap draw` command does. It runs a visual test file, saves
 * each test's image as a picture, and puts the pictures on contact sheets.
 *
 * The command runs Vitest with a project of its own, which has the settings
 * of the `vsnap` call that covers the file. It can't leave Vitest to find
 * the config, because Vitest stops at the nearest one, which may not have a
 * `vsnap` call. A package in a monorepo often has a Vite config of its own,
 * while the call is in the repository's config. So the command tries each
 * config, from the file upwards, until it loads one with a call whose root
 * holds the file.
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Writable } from 'node:stream';
import type { Plugin } from 'vitest/config';
import { type BrowserCommand, createVitest, type Reporter, type TestCase, type TestModule, type TestProject, type Vitest } from 'vitest/node';
import { toImageName } from '../image-name.ts';
import type { VisualPicture, VisualTick } from '../protocol.ts';
import { DEFAULT_SHADER_COMPILER } from '../shared/index.ts';
import { createDrawProject, DEFAULT_MAX_PIXELS, type VsnapOptions } from './config.ts';
import { listConfigFiles } from './config-files.ts';
import { type BesidePicture, createSheets, type LabelledPicture, type PictureChange } from './create-sheets.ts';
import { findCallFor, startDrawMode } from './draw-mode.ts';
import { createLayout, resolveReferencePath } from './layout.ts';
import { createPictureFolder, LAST_SET, type PictureFolder } from './picture-folder.ts';
import { decodePng, isLfsPointer, readPngShaderCompiler, type RgbaImage } from './png.ts';
import type { CropRect } from './sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the command drew from a file, and what went wrong. */
export interface Drawing {
    /** The folder that the pictures are in. */
    readonly folder: string;
    /**
     * Every sheet: those of the tests' pictures, then those of each filmstrip.
     * A drawing of one picture, as it is, doesn't have any, and nor does one
     * whose pictures are all the same as those beside them.
     */
    readonly sheets: readonly SavedSheet[];
    /** Every picture that was drawn, in the file's order. A filmstrip has one for each of its frames. */
    readonly pictures: readonly DrawnPicture[];
    /** Each test and filmstrip that ran, in the file's order, with those that failed. */
    readonly tests: readonly DrawnTest[];
    /** What the pictures were shown beside, if anything, such as `last`. */
    readonly beside: string | undefined;
    /** Whether this drawing changed any picture that was there before it, and so moved the old ones to `last`. */
    readonly hasChanged: boolean;
    /** The name of the set that the pictures were kept in, if they were. */
    readonly keep: string | undefined;
    /** What the file wrote with `console.log` outside its poses. */
    readonly logs: readonly string[];
    /** The names of the tests that didn't run, since they are skipped, or `-t` leaves them out. */
    readonly skipped: readonly string[];
    /** The errors that belong to no picture, such as one from the file's imports. */
    readonly errors: readonly string[];
}

/** An image that was saved, by its absolute path. */
export interface SavedImage {
    readonly file: string;
    readonly width: number;
    readonly height: number;
}

export interface SavedSheet extends SavedImage {
    readonly pictures: readonly DrawnPicture[];
}

export interface DrawnPicture extends SavedImage {
    /** The full name of its test or filmstrip. */
    readonly test: string;
    /** For a frame of a filmstrip, its time, with its moment's label if it has one. */
    readonly frame: VisualPicture['frame'];
    /** How it differs from the picture beside it, or undefined if it doesn't have one. */
    readonly change: PictureChange | undefined;
}

export interface DrawnTest {
    /** The test's full name. */
    readonly name: string;
    /** What the pose wrote with `console.log`. */
    readonly logs: readonly string[];
    /** What to know about its pictures, such as that one is blank. */
    readonly notes: readonly string[];
    /** For a filmstrip with a change log, what changed on each tick. */
    readonly changeLog: readonly VisualTick[];
    /** Why it couldn't be drawn, or not in full. */
    readonly errors: readonly string[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface DrawOptions {
    /** The visual test file to draw. */
    readonly file: string;
    /** Draws only the pictures whose names match this pattern, as Vitest's `-t` does. */
    readonly testNamePattern?: string;
    /** The part of each picture to show on the sheet. By default, it's the whole picture. */
    readonly crop?: CropRect;
    /** How many times to enlarge the pictures on the sheet, as a whole number. The default is 1. */
    readonly zoom?: number;
    /**
     * What to show beside each picture: `last`, `reference`, or a set that an
     * earlier drawing kept. A picture that is the same as the one beside it is
     * left off the sheets.
     */
    readonly beside?: string;
    /** Keeps the pictures in a set of this name, for a later drawing to show beside its own. */
    readonly keep?: string;
    /** The Vitest config to use, in place of the one that the command finds. */
    readonly config?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * The most pixels that a picture may have, which is a little more than a
 * 2560 by 1440 screen. The pictures aren't committed, so the visual tests'
 * budget doesn't apply. The limit is for a mistake, such as a view placed far
 * from the others, which would make an enormous picture.
 */
export const MAX_PICTURE_PIXELS = 4_000_000;

/** What `beside` calls the tests' reference images. */
export const REFERENCE_SET = 'reference';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Draws a visual test file, and returns what it drew. It throws if the file
 * can't be drawn at all. It changes the folder that the process runs in to
 * the one that holds the config, where Vitest expects to run.
 */
export async function drawFile(options: DrawOptions): Promise<Drawing> {
    const file = toAbsolutePath(options.file);
    if (!existsSync(file)) throw new Error(`${file} doesn't exist.`);
    const record: RunRecord = { saved: new Map(), logs: new Map() };
    const { vitest, call, folder, errorStream } = await openVitest({ ...options, file, record });
    try {
        const { testModules, unhandledErrors } = await vitest.start();
        const describe = (error: unknown, project?: TestProject): string => errorStream.capture(() => vitest.logger.printError(error, { project }));
        const tests = listTests(testModules);
        const drawn = tests.filter((test) => test.result().state !== 'skipped');
        const moduleErrors = testModules.flatMap((module) => listModuleErrors(module).map((error) => describe(error, module.project)));
        const saved = drawn.flatMap((test) => record.saved.get(test.id) ?? []);
        const hasChanged = saved.length > 0 && folder.savePictures(new Map(saved.map(({ name, picture }) => [name, picture])), {
            names: moduleErrors.length > 0 ? undefined : listImageNames(tests),
        });
        const shown = showPictures({ ...options, file, call, tests: drawn, record, folder });
        // After the sheets, which may show the set as it was before.
        if (options.keep !== undefined && saved.length > 0) folder.keepSet(options.keep, saved.map(({ name }) => name), { isPartial: options.testNamePattern !== undefined });
        return {
            folder: folder.dir,
            beside: options.beside,
            keep: saved.length > 0 ? options.keep : undefined,
            hasChanged,
            sheets: shown.sheets,
            pictures: shown.pictures,
            tests: drawn.map((test) => ({
                name: test.fullName,
                logs: record.logs.get(test.id) ?? [],
                notes: [...test.meta().vsnap?.pictureNotes ?? [], ...shown.notes.get(test.id) ?? []],
                changeLog: test.meta().vsnap?.changeLog ?? [],
                errors: (test.result().errors ?? []).map((error) => describe(error, test.project)),
            })),
            logs: record.logs.get(undefined) ?? [],
            skipped: tests.filter((test) => !drawn.includes(test)).map((test) => test.fullName),
            errors: [...moduleErrors, ...unhandledErrors.map((error) => describe(error))],
        };
    }
    finally {
        await vitest.close();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** What the run leaves for the command, by each test's id in Vitest. */
interface RunRecord {
    /** The pictures of each test, of which a filmstrip has one for each frame. */
    readonly saved: Map<string, SentPicture[]>;
    /** What each test wrote with `console.log`. What the file wrote outside its tests is under undefined. */
    readonly logs: Map<string | undefined, string[]>;
}

/** A picture that the page sent, to be saved and shown once the run ends. */
interface SentPicture extends LabelledPicture {
    /** What the picture's file is named for. */
    readonly name: string;
    readonly frame: VisualPicture['frame'];
    /** The label for the picture beside it, if the run shows one. */
    readonly besideLabel: RgbaImage | undefined;
    readonly shaderCompiler: string;
}

/** A picture, with its test, and the picture to show beside it. */
interface Shot {
    readonly test: TestCase;
    readonly sent: SentPicture;
    readonly beside: BesidePicture | undefined;
}

type CoveringCall = VsnapOptions & { readonly root: string };

/**
 * Starts Vitest with the config that covers the file. It tries each config,
 * from the file upwards, and throws if none covers it.
 */
async function openVitest(options: DrawOptions & { readonly record: RunRecord }): Promise<{ vitest: Vitest; call: CoveringCall; folder: PictureFolder; errorStream: ErrorStream }> {
    const { file, record, beside } = options;
    const configs = options.config === undefined ? listConfigFiles(file) : [toAbsolutePath(options.config)];
    // As Vitest's own command sets them, for configs that read them.
    process.env.TEST = 'true';
    process.env.VITEST = 'true';
    process.env.NODE_ENV ??= 'test';
    const errorStream = createErrorStream();
    const failures: string[] = [];
    for (const config of configs) {
        if (!existsSync(config)) throw new Error(`${config} doesn't exist.`);
        process.chdir(dirname(config));
        startDrawMode();
        let covering: { readonly call: CoveringCall; readonly folder: PictureFolder } | undefined;
        let isLoaded = false;
        const plugin: Plugin = {
            name: 'v-snap:draw',
            // After the config's own plugins, so that its projects are replaced.
            enforce: 'post',
            config: (loaded) => {
                isLoaded = true;
                const call = findCallFor({ file, vitestRoot: resolve(loaded.test?.root ?? loaded.root ?? '.') });
                if (call === undefined) throw new Error(`${config} doesn't cover the file.`);
                const folder = createPictureFolder({ root: call.root, file });
                covering = { call, folder };
                if (beside !== undefined) checkSet(beside, folder);
                // A test's reference was drawn within the tests' own budget. A
                // project's own budget may be larger than the command's limit.
                const maxPixels = beside === REFERENCE_SET ? call.maxPixels ?? DEFAULT_MAX_PIXELS : Math.max(MAX_PICTURE_PIXELS, call.maxPixels ?? 0);
                const commands = { saveVisualPicture: createSaveCommand(record) };
                loaded.test = { ...loaded.test, projects: [createDrawProject({ call, file, maxPixels, beside, commands })] };
            },
        };
        try {
            const vitest = await createVitest({
                config,
                watch: false,
                run: true,
                silent: false,
                ui: false,
                coverage: { enabled: false },
                testNamePattern: options.testNamePattern,
                reporters: [createLogReporter(record)],
            }, { plugins: [plugin] }, { stdout: createSilentStream(), stderr: errorStream.stream });
            if (covering !== undefined) return { vitest, ...covering, errorStream };
            await vitest.close();
        }
        catch (error) {
            // The config covers the file, so the error is about the project.
            if (covering !== undefined) throw error;
            if (!isLoaded) failures.push(`${config} couldn't be loaded: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    throw new Error([
        `v-snap couldn't find a config that covers ${file}.`,
        'A config covers it if it calls vsnap() or vsnapProjects() with a root that holds the file.',
        ...configs.length === 0 ? ['There is no Vitest or Vite config in its folder, or in any folder above it.'] : ['These were tried:', ...configs.map((config) => `  ${config}`)],
        ...failures,
    ].join('\n'));
}

/** Throws if a drawing can't show a set beside its pictures, since no drawing has kept one of that name. */
function checkSet(set: string, folder: PictureFolder): void {
    const kept = folder.listKeptSets();
    if (set === LAST_SET || set === REFERENCE_SET || kept.includes(set)) return;
    const others = kept.length === 0 ? "This file doesn't have any kept pictures yet." : `This file's kept sets are ${kept.join(', ')}.`;
    throw new Error(`--beside ${set}: there are no pictures kept as '${set}'. ${others} Keep some with --keep <name>, or use --beside ${LAST_SET} or --beside ${REFERENCE_SET}.`);
}

/** Returns the command that the page calls with each picture, which holds it until the run ends. */
function createSaveCommand(record: RunRecord): BrowserCommand<[VisualPicture, string]> {
    return (_ctx, sent, testId) => {
        const pictures = record.saved.get(testId) ?? [];
        pictures.push({
            name: sent.name,
            frame: sent.frame,
            picture: decodeImage(sent),
            label: decodeImage(sent.label),
            besideLabel: sent.besideLabel === undefined ? undefined : decodeImage(sent.besideLabel),
            shaderCompiler: sent.shaderCompiler,
        });
        record.saved.set(testId, pictures);
    };
}

/** Returns a reporter that prints nothing, and keeps what the tests wrote to the console. */
function createLogReporter(record: RunRecord): Reporter {
    return {
        onUserConsoleLog(log) {
            // Vitest names the file itself for what it wrote outside its tests.
            const id = log.taskId !== undefined && /_\d+$/.test(log.taskId) ? log.taskId : undefined;
            const logs = record.logs.get(id) ?? [];
            logs.push(log.content.trimEnd());
            record.logs.set(id, logs);
        },
    };
}

/**
 * Saves the sheets of the run's pictures, cropped, enlarged and beside others
 * as the options say. One picture alone, as it is, doesn't need a sheet. The
 * tests' pictures share sheets, and each filmstrip has sheets of its own.
 * It also returns every picture, with how it changed, and notes about those
 * that couldn't be shown in full, by each test's id.
 */
function showPictures(options: DrawOptions & { readonly call: CoveringCall; readonly tests: readonly TestCase[]; readonly record: RunRecord; readonly folder: PictureFolder }): {
    readonly pictures: readonly DrawnPicture[];
    readonly sheets: readonly SavedSheet[];
    readonly notes: ReadonlyMap<string, readonly string[]>;
} {
    const { crop, zoom = 1, beside, folder } = options;
    const notes = new Map<string, string[]>();
    const shots = options.tests.flatMap((test) => (options.record.saved.get(test.id) ?? []).map((sent): Shot => {
        let earlier: BesidePicture | undefined;
        try {
            if (beside !== undefined) earlier = readBeside({ ...options, beside, sent });
        }
        catch (error) {
            addNote(test, `${beside}: ${error instanceof Error ? error.message : String(error)}`);
        }
        return { test, sent, beside: earlier };
    }));
    const isAlone = shots.length === 1 && shots[0].beside === undefined && crop === undefined && zoom === 1;
    const groups = isAlone ? [] : [shots.filter(({ sent }) => sent.frame === undefined), ...options.tests.map((test) => shots.filter((shot) => shot.test === test && shot.sent.frame !== undefined))];
    const changes = new Map<Shot, PictureChange>();
    const created = groups.flatMap((group) => {
        // A row for each pair makes them easy to tell apart, but a filmstrip has many, and its frames are often narrow.
        const isRowEach = group.some((shot) => shot.beside !== undefined && shot.sent.frame === undefined);
        const shown = createSheets(group.map((shot) => ({ ...shot.sent, beside: shot.beside })), { crop, zoom, isRowEach });
        for (const [index, change] of shown.changes) changes.set(group[index], change);
        for (const [index, note] of shown.notes) {
            const { test, sent } = group[index];
            // Every frame has the same size, so only a note about its change is its own.
            addNote(test, sent.frame !== undefined && shown.changes.has(index) ? `${sent.frame.label}: ${note}` : note);
        }
        return shown.sheets.map((sheet) => ({ image: sheet.image, shots: sheet.pictures.map((index) => group[index]) }));
    });
    const pictures = new Map(shots.map((shot) => [shot, {
        test: shot.test.fullName,
        frame: shot.sent.frame,
        change: changes.get(shot),
        file: folder.findPicture(shot.sent.name),
        width: shot.sent.picture.width,
        height: shot.sent.picture.height,
    }]));
    return {
        pictures: [...pictures.values()],
        sheets: created.map(({ image, shots }, i) => ({
            file: folder.saveSheet(i, image),
            width: image.width,
            height: image.height,
            pictures: shots.map((shot) => pictures.get(shot)!),
        })),
        notes,
    };

    /** Adds a note for a test, once, since a filmstrip's frames often share one, such as that they are outside the crop. */
    function addNote(test: TestCase, note: string): void {
        const own = notes.get(test.id) ?? [];
        if (!own.includes(note)) own.push(note);
        notes.set(test.id, own);
    }
}

/** Returns the picture to show beside one, or undefined if there isn't one. It throws if the picture can't be read. */
function readBeside(options: { readonly beside: string; readonly sent: SentPicture; readonly file: string; readonly call: CoveringCall; readonly folder: PictureFolder }): BesidePicture | undefined {
    const { beside, sent, call } = options;
    if (sent.besideLabel === undefined) return undefined;
    if (beside !== REFERENCE_SET) {
        const picture = options.folder.readFromSet(beside, sent.name);
        return picture === undefined ? undefined : { picture, label: sent.besideLabel, isReference: false, isAcrossShaderCompilers: false };
    }
    const path = resolveReferencePath(createLayout(call), options.file, sent.name);
    if (!existsSync(path)) return undefined;
    const bytes = readFileSync(path);
    if (isLfsPointer(bytes)) throw new Error(`${path} is a Git LFS pointer, not an image. Run git lfs pull to get the image`);
    return {
        picture: decodePng(bytes),
        label: sent.besideLabel,
        isReference: true,
        isAcrossShaderCompilers: (readPngShaderCompiler(path) ?? DEFAULT_SHADER_COMPILER) !== sent.shaderCompiler,
    };
}

/** Returns the image name of each test, but for one whose name can't be an image's, which fails when it runs. */
function listImageNames(tests: readonly TestCase[]): string[] {
    return tests.flatMap((test) => {
        try {
            return [toImageName(test.fullName)];
        }
        catch {
            return [];
        }
    });
}

function listTests(modules: readonly TestModule[]): TestCase[] {
    return modules.flatMap((module) => [...module.children.allTests()]);
}

/** Returns the errors of a file that belong to none of its tests: its own, such as from an import, and its describe blocks'. */
function listModuleErrors(module: TestModule): readonly unknown[] {
    return [...module.errors(), ...[...module.children.allSuites()].flatMap((suite) => suite.errors())];
}

/**
 * Where Vitest prints errors. They go to the process's own error stream,
 * except that `capture` returns what a function prints instead, so that the
 * command can print each error under its picture.
 */
interface ErrorStream {
    readonly stream: Writable;
    readonly capture: (print: () => void) => string;
}

function createErrorStream(): ErrorStream {
    let captured: string | undefined;
    const stream = new Writable({
        write: (chunk, _encoding, done) => {
            if (captured === undefined) process.stderr.write(String(chunk));
            else captured += String(chunk);
            done();
        },
    });
    return {
        stream,
        capture(print) {
            captured = '';
            print();
            const text = captured.trim();
            captured = undefined;
            return text;
        },
    };
}

function decodeImage(image: { readonly width: number; readonly height: number; readonly pixels: string }): RgbaImage {
    // Buffer.from may return a part of a shared buffer, at any offset.
    return { width: image.width, height: image.height, pixels: new Uint8Array(Buffer.from(image.pixels, 'base64')) };
}

/** Returns a stream that drops what is written to it, for what Vitest prints about a run of tests. */
function createSilentStream(): Writable {
    return new Writable({ write: (_chunk, _encoding, done) => done() });
}

/**
 * Returns an absolute path. On Windows, its drive letter is a capital. A
 * shell can run a command in `v:`, and Node then takes `v:` and `V:` for
 * two folders, and loads a second copy of Vitest.
 */
function toAbsolutePath(path: string): string {
    return resolve(path).replace(/^[a-z]:/, (drive) => drive.toUpperCase());
}
