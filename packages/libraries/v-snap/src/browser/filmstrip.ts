import { inject, type TestContext } from 'vitest';
import type { CanvasImage } from './canvas-drawing';
import { CANVAS_DEFINITION, type CanvasTest, checkView, claimImageName, createTestFunction, drawView, type TestRunner } from './canvas-test';
import type { CanvasTestDefinition } from './canvas-test-definition';
import { type ChangeLog, createChangeLog } from './change-log';
import { createFrameQueue, type FilmstripMoment } from './frame-queue';
import { nameImage } from './judge';
import { setUpPage } from './page-setup';
import { savePicture } from './save-picture';
import { describeValue, isAllOne } from '../shared';
import { findViewSettings, type ViewSettings } from './vsnap-config';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a filmstrip's pose returns: the view, and how to move it on. */
export interface Filmstrip<V> {
    readonly view: V;
    /**
     * Moves time on by some milliseconds, for the view and whatever it shows.
     * v-snap calls it once for each tick, and awaits what it returns.
     */
    readonly advance: (deltaMs: number) => void | Promise<void>;
    /** The moments to draw, in order, in place of the `frames` and `everyMs` options. */
    readonly moments?: readonly FilmstripMoment[];
}

/** The options that every filmstrip may have, beside those of its view's renderer. */
export interface FilmstripOptions {
    /** How many frames to draw, for a filmstrip with frames at regular times. The first shows the view as the pose returns it. */
    readonly frames?: number;
    /** The time from one frame to the next, in milliseconds. Each frame is drawn on the first tick that reaches its time. */
    readonly everyMs?: number;
    /** The length of a tick, in milliseconds, which each call of `advance` moves on by. The default is 16. */
    readonly tickMs?: number;
    /** For a filmstrip with chosen moments, how long to wait for the last of them, in the filmstrip's own time. The default is 20,000 ms. */
    readonly maxMs?: number;
    /**
     * Whether to print what changed on every tick, which finds what happens
     * between the frames. It draws every tick, so it takes longer. By default, a
     * filmstrip with frames at regular times does, and one with chosen
     * moments doesn't.
     */
    readonly changeLog?: boolean;
}

/** A function that declares filmstrips of one type of view, such as `pixiFilmstrip`, with the modifiers of a test function. */
export type FilmstripFunction<V, O> = CanvasTest<Filmstrip<V>, O & FilmstripOptions>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How a filmstrip runs, in place of a test. It has minutes to finish, since a log of every tick of a whole game's screen can take that long. */
const FILMSTRIP_RUNNER: TestRunner = { run: runFilmstrip, timeout: 300_000 };

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Creates a function that declares filmstrips of the views of a definition,
 * which depends on the project's settings for a renderer, as
 * `createConfiguredTest` does for tests.
 */
export function createConfiguredFilmstrip<V, O extends object, S extends ViewSettings>(renderer: S['renderer'], define: (settings: S | undefined) => CanvasTestDefinition<V, O>): FilmstripFunction<V, O> {
    let definition: Promise<CanvasTestDefinition<V, O>> | undefined;
    return createTestFunction(() => (definition ??= findViewSettings<S>(renderer).then(define)), FILMSTRIP_RUNNER);
}

/**
 * Declares a filmstrip of a canvas, for the `v-snap draw` command. The pose
 * returns the canvas, and an `advance` function that moves time on, then
 * draws the canvas again. The canvas is read at the size that it has.
 */
export const canvasFilmstrip: FilmstripFunction<HTMLCanvasElement | OffscreenCanvas, Record<never, never>> = createTestFunction(() => Promise.resolve(CANVAS_DEFINITION), FILMSTRIP_RUNNER);

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DEFAULT_TICK_MS = 16;
const DEFAULT_MAX_MS = 20_000;

/**
 * The most pixels that a filmstrip's frames may have between them. Node holds
 * every frame until the run ends, at 4 bytes a pixel, so this is 256 MB.
 */
const MAX_FILMSTRIP_PIXELS = 64_000_000;

/** How long v-snap steps a filmstrip before it lets the page do anything else, such as answer Vitest, in milliseconds. */
const MAX_BUSY_MS = 200;

/** Poses a view, then steps it, draws its frames, and sends them to Node, which saves them. */
async function runFilmstrip(options: {
    readonly task: TestContext['task'];
    readonly definition: CanvasTestDefinition<unknown, object>;
    readonly pose: () => unknown;
    readonly options: Record<string, unknown>;
}): Promise<void> {
    const { task, definition } = options;
    if (!inject('vsnapIsDrawing')) {
        throw new Error('A filmstrip is only for looking at, so it can\'t run as a test. Draw this file with npx v-snap draw, and keep it in .vsnap/, where no test run finds it. To test a moment of an animation, declare a visual test whose pose moves the view on to it.');
    }
    const { canBeBlank, frames, everyMs, tickMs = DEFAULT_TICK_MS, maxMs = DEFAULT_MAX_MS, changeLog, ...imageOptions } = options.options as FilmstripOptions & { readonly canBeBlank?: boolean };
    const setup = await setUpPage();
    const id = nameImage(task.fullTestName);
    claimImageName(task.id, id);
    definition.beforePose?.(imageOptions);
    const strip = checkFilmstrip(await options.pose(), id.test);
    const { view, advance, moments } = strip;
    checkView(definition, view, id.test);
    try {
        const queue = createFrameQueue({ frames, everyMs, tickMs, maxMs, moments });
        const hasLog = changeLog ?? moments === undefined;
        const notes: string[] = [];
        let log: ChangeLog | undefined;
        const record = (): void => {
            task.meta.vsnap = { image: id.name, pictureNotes: notes, changeLog: log?.list() };
        };
        let first: CanvasImage | undefined;
        let frameCount = 0;
        let isBlank = true;
        let isStill = true;
        let yieldedAt = performance.now();
        for (let tick = 0; ; tick++) {
            const ms = tick * tickMs;
            const due = queue.takeDue(ms);
            if (due.length > 0 || hasLog) {
                const image = await drawView(definition, view, imageOptions);
                first ??= image;
                checkSize(image, first, queue.count);
                if (hasLog) (log ??= createChangeLog(image.width)).add(ms, image.pixels);
                for (const { name, label, isMoment } of due) {
                    frameCount++;
                    isBlank &&= isAllOne(image.pixels);
                    isStill &&= isSame(image.pixels, first.pixels);
                    await savePicture({ name: `${id.name}_${name}`, label, isMoment, testId: task.id }, image);
                }
                // As it goes, so that a filmstrip that fails still shows what it has.
                record();
            }
            if (queue.isDone()) break;
            queue.checkTime(ms + tickMs);
            await advance(tickMs);
            if (performance.now() - yieldedAt > MAX_BUSY_MS) {
                await new Promise((resolve) => setTimeout(resolve));
                yieldedAt = performance.now();
            }
        }
        if (canBeBlank !== true && isBlank) notes.push('blank: every frame is one colour all over');
        else if (isStill && frameCount > 1) notes.push('still: every frame is the same, so check that advance moves the view on');
        const unpinned = setup.takeUnpinnedFamilies();
        if (unpinned.length > 0) notes.push(`fonts: v-snap doesn't have ${unpinned.join(', ')}, so a test font stands in`);
        if (first !== undefined && first.resolution < 1) notes.push(`size: drawn at 1/${1 / first.resolution} of its full size, since it's so large`);
        record();
    }
    finally {
        definition.dispose?.(view);
    }
}

/** Checks that a pose returned a filmstrip, since the command runs files without checking their types. */
function checkFilmstrip(value: unknown, test: string): Filmstrip<unknown> {
    const strip = value as Partial<Filmstrip<unknown>> | undefined;
    if (strip?.view !== undefined && typeof strip.advance === 'function') return strip as Filmstrip<unknown>;
    throw new Error(`'${test}' poses ${describeValue(value)}. A filmstrip's pose returns its view with a function that moves time on, such as { view, advance: (deltaMs) => step(deltaMs) }.`);
}

/** Throws if a frame isn't the size of the first, or the frames would be too large together. */
function checkSize(image: CanvasImage, first: CanvasImage, frameCount: number): void {
    if (image.width !== first.width || image.height !== first.height) {
        throw new Error(`The filmstrip's frames have different sizes: ${first.width} x ${first.height}, then ${image.width} x ${image.height}. Set the width and height options, so that the frames don't follow the view's bounds. A canvas keeps one size.`);
    }
    const pixels = image.width * image.height * frameCount;
    if (pixels > MAX_FILMSTRIP_PIXELS) {
        throw new Error(`The filmstrip has ${frameCount} frames of ${image.width} x ${image.height}, which is ${pixels.toLocaleString('en-US')} pixels. The most is ${MAX_FILMSTRIP_PIXELS.toLocaleString('en-US')}. Draw fewer frames, or a smaller part of the view.`);
    }
}

function isSame(a: Uint8Array, b: Uint8Array): boolean {
    if (a === b) return true;
    const from = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2);
    const to = new Uint32Array(b.buffer, b.byteOffset, b.byteLength >> 2);
    for (let i = 0; i < from.length; i++) if (from[i] !== to[i]) return false;
    return true;
}
