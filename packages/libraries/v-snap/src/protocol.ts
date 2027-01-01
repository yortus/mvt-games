/**
 * These are the messages between the test page and Node. They are the
 * visual tests' browser commands, with their arguments and their answers.
 * The commands run in Node, and the page calls them. The page's side is in
 * `src/browser/judge.ts`, and Node's side is in `src/node/commands.ts`.
 */

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What a run does with the actual images.
 *
 * - `compare` checks them against their references.
 * - `update` also writes each actual image that changed or is new as its
 *   reference.
 * - `calibration` checks them, and rewrites the calibration set's
 *   references for the run's browser.
 */
export type VisualMode = 'compare' | 'new' | 'update' | 'calibration';

/** A family of font files that a project registers, as Node has checked it and the page loads it. */
export interface ProvidedFontFamily {
    /** The family's name, as the config gives it. */
    readonly family: string;
    readonly faces: readonly ProvidedFontFace[];
}

/** One font file of a registered family. */
export interface ProvidedFontFace {
    /** Where the page fetches the file from. */
    readonly url: string;
    /** The file's path, for messages. */
    readonly file: string;
    /** The weights that the face covers: one weight twice for a static face, or a variable face's range. */
    readonly weight: readonly [number, number];
    readonly style: 'normal' | 'italic';
}

/** How an actual image compares with its reference. */
export type VisualOutcome =
    | 'same' // identical pixels
    | 'within-tolerance' // every channel is within the tolerance, or, across shader compilers, within what one sample crossing an edge could change
    | 'differs'
    | 'new' // no reference
    | 'size' // a different size from the reference
    | 'updated' // written as the new reference, or renamed to the test's case
    | 'added' // written as the reference of a new image
    | 'case' // a reference whose name differs from the image's only in case
    | 'unsound'; // the same pixels as the reference, whose hash is missing or wrong

/**
 * Whether the project's last browser upgrade checked a reference, which shows
 * that its new browser draws the same image.
 *
 * - `checked`: it did, so a later change doesn't come from that upgrade.
 * - `unchecked`: the reference came later, such as from an older branch.
 * - `unknown`: git can't say, such as in a clone without the history.
 * - `no-git`: the project isn't in a git repository.
 */
export type UpgradeCheck = 'checked' | 'unchecked' | 'unknown' | 'no-git';

export interface VisualVerdict {
    readonly outcome: VisualOutcome;
    /**
     * The number of pixels that differ (by more than the tolerance, for an
     * image that differs), and the largest difference in any channel (0 to
     * 255).
     */
    readonly changed?: number;
    readonly maxDelta?: number;
    /** For an image that differs from a reference of another shader compiler, the pixels past the tolerance that one sample crossing an edge could explain. */
    readonly excused?: number;
    /** The shader compilers that drew the reference and the actual image, as people write their names, when they differ. */
    readonly shaderCompilers?: { readonly reference: string; readonly image: string };
    /** The versions of Chrome that drew the reference and the actual image, for an image that failed, when they differ, and whether an upgrade checked the reference. */
    readonly browsers?: { readonly reference: string; readonly image: string; readonly upgradeCheck: UpgradeCheck };
    /** The smallest rectangle holding every pixel that differs (by more than the tolerance, for an image that differs). */
    readonly changedRect?: VisualRect;
    /** The reference's size, when it differs. */
    readonly referenceSize?: string;
    /** The reference whose name differs from the image's only in case, relative to the folder that Vitest runs in. */
    readonly caseFile?: string;
    /** What is wrong with an unsound reference, such as that it carries no pixel hash. */
    readonly problem?: string;
    /**
     * The reference's path, and the paths that the actual image and the
     * diff were written to. Each path is relative to the folder that Vitest runs in.
     */
    readonly referenceFile: string;
    readonly actualFile?: string;
    readonly diffFile?: string;
    /** The test file, relative to the folder that Vitest runs in, for the command that a failure message suggests. */
    readonly testFile?: string;
    /**
     * The images of a failed comparison, by absolute path, with their sizes:
     * the reference image if there is one, the actual image, and the diff if
     * they are the same size. The test records them for Vitest's UI and
     * reports.
     */
    readonly images?: readonly VisualVerdictImage[];
    /** Whether the run shows the image on a sheet of changes, so the page draws its labels, and sends them with `labelVisualChange`. */
    readonly needsLabels?: boolean;
}

/** One image of a failed comparison. */
export interface VisualVerdictImage {
    readonly name: 'reference' | 'actual' | 'diff';
    readonly path: string;
    readonly width: number;
    readonly height: number;
}

/**
 * Which images a request is about: those of the test file that calls, or
 * the calibration set, which is checked before any test.
 */
export interface VisualScope {
    readonly isCalibration?: boolean;
}

/** Identifies an image by the file name of its reference and the full name of the test that produces it. */
export interface VisualImageId extends VisualScope {
    readonly name: string;
    readonly test: string;
}

/**
 * An actual image's pixels as sent to Node. They are RGBA, with rows from the top,
 * encoded in base64.
 */
export interface VisualImagePayload extends VisualImageId {
    readonly width: number;
    readonly height: number;
    readonly hash: string;
    readonly pixels: string;
}

/** The labels for an image on a sheet that shows it before and after a change, and which pixels changed. */
export interface VisualChangeLabels {
    readonly before: VisualLabel;
    readonly after: VisualLabel;
    readonly changed: VisualLabel;
}

/**
 * A picture that the `draw` command asked for, as sent to Node, which saves
 * it. Its pixels are RGBA, with rows from the top, encoded in base64.
 */
export interface VisualPicture {
    /**
     * What the picture's file is named for: the test's image name, and for a
     * frame of a filmstrip, an underscore and the frame's own name. An image
     * name never has an underscore.
     */
    readonly name: string;
    /** For a frame of a filmstrip, what the sheet calls it, and whether it's of a chosen moment. */
    readonly frame?: { readonly label: string; readonly isMoment: boolean };
    readonly width: number;
    readonly height: number;
    readonly pixels: string;
    /** The test's full name, or the frame's time, drawn as an image, to go above the picture on a sheet. */
    readonly label: VisualLabel;
    /** The label of the picture that is shown beside it, for a run that shows one. */
    readonly besideLabel?: VisualLabel;
    /** The shader compiler that drew the picture. */
    readonly shaderCompiler: string;
}

/** A line or more of text, drawn as an image, with its pixels as a picture's are. */
export interface VisualLabel {
    readonly width: number;
    readonly height: number;
    readonly pixels: string;
}

/** What changed in a filmstrip on one tick, since the tick before. */
export interface VisualTick {
    /** The filmstrip's time at the end of the tick. */
    readonly ms: number;
    /** The share of the pixels that changed, from 0 to 1. */
    readonly share: number;
    /** How much they changed by, in total. A pixel that goes from black to white counts as 1. */
    readonly amount: number;
    /** The pixels that changed on this tick and returned to their old colours on the next, and the smallest rectangle that holds them. The last tick doesn't have a next one, so it doesn't say. */
    readonly changedBack?: { readonly count: number; readonly rect?: VisualRect };
}

/** A rectangle of the top-level page, in whole CSS pixels. */
export interface VisualRect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Facts about the browser and page, which must match the reference environment's. */
export interface VisualEnvironment {
    readonly browser: string;
    readonly webglRenderer: string;
    readonly locale: string;
    readonly timeZone: string;
    readonly devicePixelRatio: number;
}

/** What the environment check found. */
export interface VisualEnvironmentCheck {
    /** Each fact that differs from the reference environment's. */
    readonly problems: readonly string[];
    /** What the run draws with, for an error's message: the browser that v-snap chose, and the Playwright that drives it. */
    readonly drawsWith: string;
}

/** What Node tells the page once for each test file, and for the calibration set. */
export interface VisualSession {
    readonly mode: VisualMode;
    /** The hash of each reference in scope, by image name. */
    readonly hashes: Readonly<Record<string, string>>;
    /**
     * For the calibration set, whether this process has already checked it,
     * as it has when a run in watch mode opens a new page.
     */
    readonly isCalibrated: boolean;
}

/** A visual test's timings and outcome. They are attached to each test for the run's summary. */
export interface VisualTestMeta {
    readonly outcome: VisualOutcome;
    readonly width: number;
    readonly height: number;
    /** Image pixels per view pixel. This is 1, or less for a big smooth view drawn to fit the budget. */
    readonly resolution: number;
    /** Milliseconds spent in each stage. The stages are pose, prepare, draw, hash and compare. */
    readonly ms: Readonly<Record<string, number>>;
}

/**
 * What v-snap records on each visual test, for its reporter. It is the test's
 * one entry in Vitest's task meta, which the page hands to Node with the
 * test, and which the Vitest UI shows as the test's meta.
 */
export interface VsnapTestRecord {
    /**
     * The test's image name. It is set as the test starts, so a test that
     * fails before its actual image is produced still counts as using its
     * reference.
     */
    readonly image: string;
    /** The test's outcome, size and timings, once its image is judged. */
    readonly result?: VisualTestMeta;
    /** For the `draw` command, what to say about the picture, once it's saved, such as that it's blank. */
    readonly pictureNotes?: readonly string[];
    /** For a filmstrip with a change log, what changed on each tick. */
    readonly changeLog?: readonly VisualTick[];
}

declare module 'vitest' {
    interface TaskMeta {
        /** What v-snap records on a visual test, for the run's checks and summary. */
        vsnap?: VsnapTestRecord;
    }
    interface ProvidedContext {
        /** The size budget in pixels, provided by the config (`maxPixels`). */
        vsnapMaxPixels: number;
        /** The path of the project's `vsnap.config`, or where v-snap looked for it, for messages. */
        vsnapConfigFile: string;
        /** The font families that the project registers for canvas text (`fonts`). */
        vsnapFonts: readonly ProvidedFontFamily[];
        /** Whether the `draw` command runs the tests, to save their images, and not to compare them. */
        vsnapIsDrawing: boolean;
        /** For the `draw` command, the name of what it shows beside each picture, such as `last`, or an empty string if it shows the pictures alone. */
        vsnapBeside: string;
    }
}

/** The commands as the page calls them. The context argument that Node receives is left out. */
export interface VisualCommands {
    openVisualSession: (scope: VisualScope) => Promise<VisualSession>;
    /**
     * Sends Node an actual image whose hash is not its
     * reference's. Node compares the two images, writes the files, and returns
     * the verdict.
     */
    judgeVisualMismatch: (image: VisualImagePayload) => Promise<VisualVerdict>;
    /** Sends Node the labels of an image that it has just judged, if the verdict asked for them. */
    labelVisualChange: (id: VisualImageId, labels: VisualChangeLabels) => Promise<void>;
    /**
     * Checks the browser's facts against the reference environment's. Returns
     * what differed.
     */
    checkVisualEnvironment: (environment: VisualEnvironment) => Promise<VisualEnvironmentCheck>;
    /** Records that the calibration set matched, with the names of its images. Any page that opens later then skips the set. */
    recordVisualCalibration: (names: readonly string[]) => Promise<void>;
    /** Stops the run before any more tests, with one error. */
    abortVisualRun: (message: string) => Promise<void>;
    /** Saves a picture of a test, by the test's id, for the `draw` command, whose project has this command alone. A filmstrip sends each of its frames. */
    saveVisualPicture: (picture: VisualPicture, testId: string) => Promise<void>;
}
