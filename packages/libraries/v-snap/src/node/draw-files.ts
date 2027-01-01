/**
 * What the `v-snap draw` command does. It runs visual test files, saves
 * each test's image as a picture, and puts the pictures on contact sheets.
 * Each file has a folder and sheets of its own.
 *
 * The command runs Vitest once for all the files, with projects of its own.
 * Each has the settings of a `vsnap` call, and runs the files that the call
 * covers (see open-vitest.ts).
 */

import { existsSync, readFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import type { BrowserCommand, Reporter, TestCase, TestModule, TestProject } from 'vitest/node';
import { toImageName } from '../image-name.ts';
import type { VisualPicture, VisualTick } from '../protocol.ts';
import { DEFAULT_SHADER_COMPILER } from '../shared/index.ts';
import { createDrawProject, DEFAULT_MAX_PIXELS } from './config.ts';
import { listConfigFiles } from './config-files.ts';
import { type BesidePicture, createSheets, type LabelledPicture, type PictureChange } from './create-sheets.ts';
import { findCallFor, type ResolvedCall } from './command-mode.ts';
import { createLayout, resolveReferencePath } from './layout.ts';
import { listModuleErrors, type OpenedVitest, openVitest, toAbsolutePath } from './open-vitest.ts';
import { createPictureFolder, LAST_SET, type PictureFolder } from './picture-folder.ts';
import { decodePng, isLfsPointer, readPngShaderCompiler, type RgbaImage } from './png.ts';
import type { CropRect } from './sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the command drew, and what went wrong. */
export interface Drawing {
    /** What it drew from each file, in the order that they were named. */
    readonly files: readonly DrawnFile[];
    /** What the pictures were shown beside, if anything, such as `last`. */
    readonly beside: string | undefined;
    /** What the files wrote with `console.log` outside their poses. Vitest doesn't say which file wrote it. */
    readonly logs: readonly string[];
    /** The errors that belong to no file. */
    readonly errors: readonly string[];
    /**
     * The messages of the errors that Vite printed as it loaded the files,
     * such as an import that it couldn't find. A file that imports the one at
     * fault has an error too, but its message only says that it didn't load.
     */
    readonly loadErrors: readonly string[];
}

/** What the command drew from one file. */
export interface DrawnFile {
    /** The file's path, as it was named to the command. */
    readonly path: string;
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
    /** Whether this drawing changed any picture that was there before it, and so moved the old ones to `last`. */
    readonly hasChanged: boolean;
    /** The name of the set that the pictures were kept in, if they were. */
    readonly keep: string | undefined;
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
    /** The visual test files to draw, of which there is at least one. */
    readonly files: readonly string[];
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
 * Draws visual test files, and returns what it drew. It throws if they can't
 * be drawn at all. It changes the folder that the process runs in to the one
 * that holds the config, where Vitest expects to run.
 */
export async function drawFiles(options: DrawOptions): Promise<Drawing> {
    // A file that is named twice is drawn once, under its first name.
    const paths = new Map<string, string>();
    for (const path of options.files) {
        const file = toAbsolutePath(path);
        if (!existsSync(file)) throw new Error(`${file} doesn't exist.`);
        if (!paths.has(file)) paths.set(file, path);
    }
    const record: RunRecord = { saved: new Map(), logs: new Map() };
    const { vitest, chosen: sources, errorStream } = await openDrawing({ ...options, files: [...paths.keys()], record });
    try {
        const { testModules, unhandledErrors } = await vitest.start();
        const describe = (error: unknown, project?: TestProject): string => errorStream.capture(() => vitest.logger.printError(error, { project }));
        return {
            files: sources.map((source) => saveDrawnFile({ ...options, ...source, path: paths.get(source.file)!, modules: listModules(testModules, source.file), record, describe })),
            beside: options.beside,
            logs: record.logs.get(undefined) ?? [],
            errors: unhandledErrors.map((error) => describe(error)),
            loadErrors: listLoadErrors(errorStream.readPrinted()),
        };
    }
    finally {
        await vitest.close();
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A file to draw, with the call that covers it, and the folder for its pictures. */
interface DrawSource {
    readonly file: string;
    readonly call: ResolvedCall;
    readonly folder: PictureFolder;
}

/** What the run leaves for the command, by each test's id in Vitest. */
interface RunRecord {
    /** The pictures of each test, of which a filmstrip has one for each frame. */
    readonly saved: Map<string, SentPicture[]>;
    /** What each test wrote with `console.log`. What the files wrote outside their tests is under undefined. */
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

/**
 * Opens Vitest with the config that covers the files. It tries each config,
 * from the first file upwards, and throws if none covers them all.
 */
function openDrawing(options: DrawOptions & { readonly record: RunRecord }): Promise<OpenedVitest<readonly DrawSource[]>> {
    const { files, record, beside } = options;
    return openVitest({
        configs: options.config === undefined ? listConfigFiles(files[0]) : [toAbsolutePath(options.config)],
        choose: (calls) => {
            const sources = files.flatMap((file): DrawSource[] => {
                const call = findCallFor(file, calls);
                return call === undefined ? [] : [{ file, call, folder: createPictureFolder({ root: call.root, file }) }];
            });
            return sources.length === files.length ? sources : undefined;
        },
        createProjects: (sources) => {
            checkFolders(sources);
            if (beside !== undefined) checkSet(beside, sources);
            return [...new Set(sources.map(({ call }) => call))].map((call) => {
                // A test's reference was drawn within the tests' own budget. A
                // project's own budget may be larger than the command's limit.
                const maxPixels = beside === REFERENCE_SET ? call.maxPixels ?? DEFAULT_MAX_PIXELS : Math.max(MAX_PICTURE_PIXELS, call.maxPixels ?? 0);
                const own = sources.filter((source) => source.call === call).map(({ file }) => file);
                return createDrawProject({ call, files: own, maxPixels, beside, commands: { saveVisualPicture: createSaveCommand(record) } });
            });
        },
        reporters: [createLogReporter(record)],
        testNamePattern: options.testNamePattern,
        notFound: files.length === 1
            ? `v-snap couldn't find a config that covers ${files[0]}.\nA config covers it if it calls vsnap() or vsnapProjects() with a root that holds the file.`
            : `v-snap couldn't find one config that covers all ${files.length} files.\nA config covers a file if it calls vsnap() or vsnapProjects() with a root that holds the file. Draw files that have different configs in separate commands.`,
    });
}

/** Throws if two files would save their pictures in one folder, such as `lever.ts` and `lever.tsx`. */
function checkFolders(sources: readonly DrawSource[]): void {
    const files = new Map<string, string>();
    for (const { file, folder } of sources) {
        const other = files.get(folder.dir);
        if (other !== undefined) throw new Error(`${other} and ${file} would both save their pictures in ${folder.dir}. Rename one, or draw them in separate commands.`);
        files.set(folder.dir, file);
    }
}

/** Throws if a drawing can't show a set beside its pictures, since none of its files has a kept set of that name. */
function checkSet(set: string, sources: readonly DrawSource[]): void {
    const kept = [...new Set(sources.flatMap(({ folder }) => folder.listKeptSets()))];
    if (set === LAST_SET || set === REFERENCE_SET || kept.includes(set)) return;
    const isOne = sources.length === 1;
    const others = kept.length === 0
        ? `${isOne ? "This file doesn't" : "These files don't"} have any kept pictures yet.`
        : `${isOne ? "This file's" : "These files'"} kept sets are ${kept.join(', ')}.`;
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
            // Outside the tests, Vitest gives an id that isn't a test's.
            const id = log.taskId !== undefined && /_\d+$/.test(log.taskId) ? log.taskId : undefined;
            const logs = record.logs.get(id) ?? [];
            logs.push(log.content.trimEnd());
            record.logs.set(id, logs);
        },
    };
}

/** Saves the pictures and sheets of one file, once the run has ended, and returns what it drew. */
function saveDrawnFile(options: DrawOptions & DrawSource & {
    readonly path: string;
    /** What Vitest ran of the file, which is one module. */
    readonly modules: readonly TestModule[];
    readonly record: RunRecord;
    /** Returns an error as Vitest prints it. */
    readonly describe: (error: unknown, project: TestProject) => string;
}): DrawnFile {
    const { modules, record, folder, describe } = options;
    const tests = listTests(modules);
    const drawn = tests.filter((test) => test.result().state !== 'skipped');
    const errors = modules.flatMap((module) => listModuleErrors(module).map((error) => describe(error, module.project)));
    const saved = drawn.flatMap((test) => record.saved.get(test.id) ?? []);
    const hasChanged = saved.length > 0 && folder.savePictures(new Map(saved.map(({ name, picture }) => [name, picture])), {
        names: errors.length > 0 ? undefined : listImageNames(tests),
    });
    const shown = showPictures({ ...options, tests: drawn });
    // After the sheets, which may show the set as it was before.
    if (options.keep !== undefined && saved.length > 0) folder.keepSet(options.keep, saved.map(({ name }) => name), { isPartial: options.testNamePattern !== undefined });
    return {
        path: options.path,
        folder: folder.dir,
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
        skipped: tests.filter((test) => !drawn.includes(test)).map((test) => test.fullName),
        errors,
    };
}

/**
 * Saves the sheets of a file's pictures, cropped, enlarged and beside others
 * as the options say. One picture alone, as it is, doesn't need a sheet. The
 * tests' pictures share sheets, and each filmstrip has sheets of its own.
 * It also returns every picture, with how it changed, and notes about those
 * that couldn't be shown in full, by each test's id.
 */
function showPictures(options: DrawOptions & DrawSource & { readonly tests: readonly TestCase[]; readonly record: RunRecord }): {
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
function readBeside(options: { readonly beside: string; readonly sent: SentPicture; readonly file: string; readonly call: ResolvedCall; readonly folder: PictureFolder }): BesidePicture | undefined {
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

/** Returns the message of each error that Vite printed as it loaded a file, once each. */
function listLoadErrors(printed: string): string[] {
    return [...new Set([...stripVTControlCharacters(printed).matchAll(/Internal server error: (.+)/g)].map((match) => match[1].trim()))];
}

/** Returns what Vitest ran of a file. */
function listModules(modules: readonly TestModule[], file: string): readonly TestModule[] {
    const exact = modules.filter((module) => toAbsolutePath(module.moduleId) === file);
    // Where the file system ignores case, the file may have been named in another.
    return exact.length > 0 ? exact : modules.filter((module) => toAbsolutePath(module.moduleId).toLowerCase() === file.toLowerCase());
}

function listTests(modules: readonly TestModule[]): TestCase[] {
    return modules.flatMap((module) => [...module.children.allTests()]);
}

function decodeImage(image: { readonly width: number; readonly height: number; readonly pixels: string }): RgbaImage {
    // Buffer.from may return a part of a shared buffer, at any offset.
    return { width: image.width, height: image.height, pixels: new Uint8Array(Buffer.from(image.pixels, 'base64')) };
}
