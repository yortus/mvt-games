import { expect, inject, recordArtifact, test, type TestContext, type TestOptions } from 'vitest';
import { type CanvasImage, checkCanvasBudget, isCanvas, readCanvas } from './canvas-drawing';
import type { CanvasTestDefinition } from './canvas-test-definition';
import { OWN_BASE, pointAtDeclaration } from './declaration';
import { drawLabel } from './draw-label';
import { describeFailure, hashPixels, isPass, nameImage, openSession, toBase64, visualCommands } from './judge';
import { type PageSetup, setUpPage } from './page-setup';
import { savePicture } from './save-picture';
import type { VisualChangeLabels, VisualTestMeta, VisualVerdict } from '../protocol';
import { describeValue, isAllOne } from '../shared';
import { splitTestOptions, type VitestTestOptions } from './test-options';
import { findViewSettings, type ViewSettings } from './vsnap-config';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A test function's forms. A test may leave out its options if they are all
 * optional, as Pixi's are. They may also hold `canBeBlank`, and Vitest's
 * `timeout`, `retry`, `repeats` and `fails`.
 */
export type CanvasTestForms<V, O, A extends readonly unknown[] = []> =
    & ((name: string, options: O & CanvasTestExtras, pose: CasePose<V, A>) => void)
    & (object extends O ? (name: string, pose: CasePose<V, A>) => void : unknown);

/** The options that every visual test may have, beside those of its view's renderer. */
export interface CanvasTestExtras extends VitestTestOptions {
    /**
     * Whether the image may be one colour all over. By default, such an image
     * fails, since it usually means that the view drew nothing. A view that
     * is meant to be one colour, such as an empty panel, sets this.
     */
    readonly canBeBlank?: boolean;
}

/**
 * A pose with the arguments of a case, for `.each` and `.for`, which declare
 * one test for each case of a table. A plain pose doesn't have any.
 */
export type CasePose<V, A extends readonly unknown[]> = (...args: A) => V | Promise<V>;

/**
 * A test function with Vitest's modifiers, which work as they do on Vitest's
 * `test`. `D` is the function's declarer, with `each` and `for`, which each
 * modifier but `todo` has too, as in `pixiTest.skip.each(cases)`.
 */
export type WithModifiers<D> = D & {
    readonly skip: D;
    readonly only: D;
    readonly todo: (name: string) => void;
    /** Skips the test when the condition is true, as Vitest's `test.skipIf` does. */
    readonly skipIf: (condition: unknown) => D;
    /** Runs the test only when the condition is true, as Vitest's `test.runIf` does. */
    readonly runIf: (condition: unknown) => D;
};

/**
 * A test function's forms, with `.each` and `.for`. `.each(cases)` declares a
 * test for each case, and passes the case to the pose, spread if it is an
 * array, as Vitest's `test.each` does. `.for(cases)` passes each case
 * whole, as `test.for` does. The name can show the case, as Vitest's names
 * do, with `%s` or `$property`.
 */
export type CanvasTestDeclarer<V, O> = CanvasTestForms<V, O> & {
    readonly each: <const T>(cases: readonly T[]) => CanvasTestForms<V, O, CaseArgs<T>>;
    readonly for: <const T>(cases: readonly T[]) => CanvasTestForms<V, O, [T]>;
};

/**
 * A function that declares visual tests of one type of view, such as
 * `pixiTest`, with Vitest's modifiers. `V` is the view's type, and `O` is the
 * type of its tests' options.
 */
export type CanvasTest<V, O> = WithModifiers<CanvasTestDeclarer<V, O>>;

/** The arguments that `.each` passes for a case: the case's items if it is an array, as Vitest's `test.each` spreads them, or else the case. */
export type CaseArgs<T> = T extends readonly unknown[] ? [...T] : [T];

/** What a declared test does as it runs, such as compare its view's image, or draw a filmstrip. */
export interface TestRunner {
    readonly run: (options: {
        readonly task: TestContext['task'];
        readonly definition: AnyDefinition;
        readonly pose: () => unknown;
        readonly options: Record<string, unknown>;
    }) => Promise<void>;
    /** The time that it may take, in milliseconds, unless its options say. By default, it's the project's. */
    readonly timeout?: number;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Creates a function that declares visual tests of one type of view, which a
 * definition says how to draw. Use it for a renderer that v-snap doesn't
 * support itself. Export the function from a module of your own, and import it
 * in your tests.
 *
 * Each test calls its pose, checks that the pose returned a view of that
 * type, draws the view, and compares the actual image with its reference
 * image. By default, the reference is
 * `<the test file's stem>.<describe blocks>-<name>.png`, beside the test file.
 * Every visual test runs in one page, one at a time.
 */
export function createCanvasTest<V, O extends object = Record<never, never>>(definition: CanvasTestDefinition<V, O>): CanvasTest<V, O> {
    return createTestFunction(() => Promise.resolve(definition));
}

/**
 * Creates a test function whose definition depends on the project's settings
 * for a renderer, such as `pixiViews()`. The page loads them from the
 * project's `vsnap.config.ts` before it loads any test file, and passes them
 * to `define` as the first test runs. If the project doesn't have settings
 * for the renderer, it passes undefined.
 */
export function createConfiguredTest<V, O extends object, S extends ViewSettings>(renderer: S['renderer'], define: (settings: S | undefined) => CanvasTestDefinition<V, O>): CanvasTest<V, O> {
    let definition: Promise<CanvasTestDefinition<V, O>> | undefined;
    return createTestFunction(() => (definition ??= findViewSettings<S>(renderer).then(define)));
}

/**
 * Declares a visual test of a canvas that the pose drew, with a 2D or a WebGL
 * context, and returned. The canvas is read at the size that it has. To test
 * a Pixi view, use `pixiTest` from `v-snap/pixi`, and for a three.js view,
 * `threeTest` from `v-snap/three`.
 */
export const canvasTest: CanvasTest<HTMLCanvasElement | OffscreenCanvas, Record<never, never>> = createTestFunction(() => Promise.resolve(CANVAS_DEFINITION));

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type ImageId = ReturnType<typeof nameImage>;

/** The width that a before or after image's label fits, about that of the enlarged part that a sheet shows of a small change. */
const SHEET_PART_WIDTH = 400;

/** A definition of any type of view. */
type AnyDefinition = CanvasTestDefinition<unknown, object>;

/** The definition of `canvasTest` and `canvasFilmstrip`, whose view is already drawn. The pose made the canvas, and may draw on it again, so it isn't disposed of. */
export const CANVAS_DEFINITION: CanvasTestDefinition<HTMLCanvasElement | OffscreenCanvas, Record<never, never>> = {
    viewName: 'a canvas',
    isView: isCanvas,
    draw: (canvas) => canvas,
};

/** A pose of any test, which takes its case's arguments, if it has a case. */
type AnyPose = (...args: readonly unknown[]) => unknown;

/**
 * Declares a test with one of Vitest's declarers. The test's function gets
 * the arguments of its case, which a plain test has none of, and the test's
 * context.
 */
type Declare = (name: string, options: TestOptions, fn: (args: readonly unknown[], context: TestContext) => Promise<void>) => void;

/**
 * Returns a test function, with Vitest's modifiers, for the views of a
 * definition, which it finds as each test runs. Each declaration keeps its
 * stack, the call in the test file, so that an error that v-snap throws
 * points there. The runner says what a test does as it runs. By default, it
 * compares the view's image with its reference. `P` is what its poses
 * return, and `Q` is the type of its options, if they aren't the view and the
 * options of the definition alone.
 */
export function createTestFunction<V, O extends object, P = V, Q = O>(findDefinition: () => Promise<CanvasTestDefinition<V, O>>, runner: TestRunner = { run: runTest }): CanvasTest<P, Q> {
    const create = (declare: Declare) => (name: string, optionsOrPose: object | AnyPose, pose?: AnyPose): void => {
        const declaration = new Error().stack;
        const [viewPose, options] = sortArguments(optionsOrPose, pose);
        const { test: testOptions, image } = splitTestOptions(options);
        declare(name, { ...runner.timeout === undefined ? {} : { timeout: runner.timeout }, ...testOptions }, async (args, { task }) => {
            try {
                await runner.run({ task, definition: await findDefinition() as unknown as AnyDefinition, pose: () => viewPose(...args), options: image });
            }
            catch (error) {
                throw pointAtDeclaration(error, { declaration, ownBase: OWN_BASE });
            }
        });
    };
    const plain = (declareTest: typeof test.skip): Declare => (name, options, fn) => declareTest(name, options, (context) => fn([], context));
    const forCases = (declareTest: typeof test.skip, cases: readonly unknown[], isSpread: boolean): Declare => (name, options, fn) => {
        declareTest.for(cases)(name, options, (item, context) => fn(isSpread && Array.isArray(item) ? item : [item], context));
    };
    // A declarer, with `each` and `for`, from one of Vitest's.
    const declarer = (declareTest: typeof test.skip) => Object.assign(create(plain(declareTest)), {
        each: (cases: readonly unknown[]) => create(forCases(declareTest, cases, true)),
        for: (cases: readonly unknown[]) => create(forCases(declareTest, cases, false)),
    });
    return Object.assign(declarer(test), {
        skip: declarer(test.skip),
        only: declarer(test.only),
        skipIf: (condition: unknown) => declarer(test.skipIf(condition) as typeof test.skip),
        runIf: (condition: unknown) => declarer(test.runIf(condition) as typeof test.skip),
        todo: (name: string) => test.todo(name),
    }) as unknown as CanvasTest<P, Q>;
}

/**
 * Returns a declaration's pose and options, in that order. A declaration
 * has its options before its pose, as Vitest's `test` does, or its pose
 * alone.
 */
function sortArguments(optionsOrPose: object | AnyPose, pose: AnyPose | undefined): [AnyPose, object] {
    if (typeof optionsOrPose === 'function') return [optionsOrPose as AnyPose, {}];
    if (pose === undefined) throw new Error('A visual test with options needs a pose after them.');
    return [pose, optionsOrPose];
}

/**
 * Runs one test: poses its view, draws it, and compares its image with its
 * reference. For the `draw` command, it saves the image instead.
 */
async function runTest(options: {
    readonly task: TestContext['task'];
    readonly definition: AnyDefinition;
    readonly pose: () => unknown;
    readonly options: Record<string, unknown>;
}): Promise<void> {
    const { task, definition } = options;
    const { canBeBlank, ...imageOptions } = options.options;
    const setup = await setUpPage();
    const id = nameImage(task.fullTestName);
    task.meta.vsnap = { image: id.name };
    claimImageName(task.id, id);
    const ms: Record<string, number> = {};
    definition.beforePose?.(imageOptions);
    let t = performance.now();
    const view = await options.pose();
    ms.pose = performance.now() - t;
    checkView(definition, view, id.test);
    let image: CanvasImage;
    try {
        image = await drawView(definition, view, imageOptions, ms);
    }
    finally {
        definition.dispose?.(view);
    }
    if (inject('vsnapIsDrawing')) return finishPicture({ task, id, image, canBeBlank: canBeBlank === true, setup });
    if (canBeBlank !== true && isAllOne(image.pixels)) {
        const blankHint = definition.blankHint === undefined ? '' : ` ${definition.blankHint}`;
        throw new Error(`The actual image '${id.name}' is blank. The view drew nothing inside it.${blankHint} A view that is meant to be one colour sets canBeBlank: true.`);
    }
    const unpinned = setup.takeUnpinnedFamilies();
    if (unpinned.length > 0) {
        throw new Error(`The view in '${id.test}' asks for fonts that visual tests can't draw: ${unpinned.join(', ')}. Register their font files with the fonts option of v-snap's Vitest plugin, and the text is drawn in them. Or end each font list with sans-serif or monospace, and the text is drawn in the test font of that kind.`);
    }
    t = performance.now();
    const hash = await hashPixels(image.width, image.height, image.pixels);
    ms.hash = performance.now() - t;
    const session = await openSession({});
    t = performance.now();
    const verdict: VisualVerdict = session.hashes[id.name] === hash
        ? { outcome: 'same', referenceFile: id.name }
        : await visualCommands.judgeVisualMismatch({
                ...id,
                width: image.width,
                height: image.height,
                hash,
                pixels: toBase64(image.pixels),
            });
    ms.compare = performance.now() - t;
    if (verdict.needsLabels === true) await visualCommands.labelVisualChange(id, drawChangeLabels(id.test));
    await finishTest(task, { id, verdict, image, ms });
}

/** Draws the labels for a test's image on a sheet that shows how it changed. They name the test file too, since the sheet shows other files' tests. */
function drawChangeLabels(test: string): VisualChangeLabels {
    const file = (expect.getState().testPath ?? '').replace(/^.*[\\/]/, '').replace(/(?:\.test)?\.\w+$/, '');
    const draw = (picture: string) => drawLabel(`${file} > ${test}: ${picture}`, SHEET_PART_WIDTH);
    return { before: draw('before'), after: draw('after'), changed: draw('changed pixels') };
}

/** Throws if a pose returned something other than a view that its definition can draw. */
export function checkView(definition: AnyDefinition, view: unknown, test: string): void {
    if (!definition.isView(view)) throw new Error(describeMismatch(definition, view, test));
}

/** Prepares a view as its definition says, and draws it. `ms` gets the time that each step takes. */
export async function drawView(definition: AnyDefinition, view: unknown, options: object, ms: Record<string, number> = {}): Promise<CanvasImage> {
    let t = performance.now();
    definition.prepare?.(view);
    ms.prepare = performance.now() - t;
    t = performance.now();
    const maxPixels = inject('vsnapMaxPixels');
    const drawn = await definition.draw(view, { ...options, maxPixels });
    let image: CanvasImage;
    if (isCanvas(drawn)) {
        checkCanvasBudget(drawn, maxPixels);
        image = readCanvas(drawn);
    }
    else {
        image = drawn;
    }
    ms.draw = performance.now() - t;
    return image;
}

/** Describes what a pose returned in place of a view that its test function can draw, and says what to do. */
function describeMismatch(definition: AnyDefinition, view: unknown, test: string): string {
    if (view === undefined) return `'${test}' poses undefined. A pose returns its view, so a pose with a block body ends with return.`;
    const problem = `'${test}' poses ${describeValue(view)}, which is not ${definition.viewName}.`;
    if (definition === CANVAS_DEFINITION) {
        return `${problem} canvasTest tests a canvas that the pose drew itself. Test a Pixi view with pixiTest, from 'v-snap/pixi', and a three.js view with threeTest, from 'v-snap/three'. `
            + "For another renderer's views, create a test function with createCanvasTest. v-snap doesn't test HTML views.";
    }
    if (isCanvas(view)) return `${problem} Test a canvas that a pose drew with canvasTest, from 'v-snap'.`;
    return `${problem} Declare the test with the test function for its renderer. If it is ${definition.viewName}, the project may have a second copy of its library.`;
}

/**
 * Forgets the image names that the running file's tests claimed. The setup
 * file calls it as each test file starts, since the test files share one
 * page.
 */
export function forgetImageNames(): void {
    imageNames.clear();
}

/** The image names that the running file's tests claimed, in lower case, with the test that claimed each. */
const imageNames = new Map<string, { readonly taskId: string; readonly test: string }>();

/**
 * Throws if another test of the file has claimed the same image name, so
 * that the two would share one reference image, and each would overwrite
 * the other's. Names that differ only in punctuation give one image name,
 * and names that differ only in case give one file on macOS and Windows. A
 * test that runs again, by `retry` or `repeats`, is the same test.
 */
export function claimImageName(taskId: string, id: ImageId): void {
    const key = id.name.toLowerCase();
    const owner = imageNames.get(key);
    if (owner !== undefined && owner.taskId !== taskId) {
        throw new Error(`'${id.test}' and '${owner.test}' have one reference image, '${id.name}', since their names differ only in punctuation or case, so each would overwrite the other's. Rename one.`);
    }
    imageNames.set(key, { taskId, test: id.test });
}

/**
 * Saves a test's image as a picture, for the `draw` command, and records what
 * to say about it. What would fail a test, but still leaves a picture to
 * look at, is only a note.
 */
async function finishPicture(options: {
    readonly task: TestContext['task'];
    readonly id: ImageId;
    readonly image: CanvasImage;
    readonly canBeBlank: boolean;
    readonly setup: PageSetup;
}): Promise<void> {
    const { id, image } = options;
    const pictureNotes: string[] = [];
    if (!options.canBeBlank && isAllOne(image.pixels)) pictureNotes.push('blank: the picture is one colour all over');
    const unpinned = options.setup.takeUnpinnedFamilies();
    if (unpinned.length > 0) pictureNotes.push(`fonts: v-snap doesn't have ${unpinned.join(', ')}, so a test font stands in`);
    if (image.resolution < 1) pictureNotes.push(`size: drawn at 1/${1 / image.resolution} of its full size, since it's so large`);
    await savePicture({ name: id.name, label: id.test, testId: options.task.id }, image);
    options.task.meta.vsnap = { image: id.name, pictureNotes };
}

/** Records a test's outcome and timings for the run's summary, and fails the test if its image differs. */
async function finishTest(task: TestContext['task'], result: {
    readonly id: ImageId;
    readonly verdict: VisualVerdict;
    readonly image: CanvasImage;
    readonly ms: Record<string, number>;
}): Promise<void> {
    const { id, verdict, image, ms } = result;
    const visual: VisualTestMeta = { outcome: verdict.outcome, width: image.width, height: image.height, resolution: image.resolution, ms };
    task.meta.vsnap = { image: id.name, result: visual };
    if (isPass(verdict)) return;
    const message = describeFailure(id.name, verdict, id.test);
    if (verdict.images !== undefined && verdict.images.length > 0) {
        // The same record as Vitest's own screenshot assertion makes, so that
        // its UI and reports show the reference, actual and diff images. Its
        // type is one of Vitest's own, which Vitest's types declare but its
        // documentation doesn't promise; it is the only one whose images the
        // UI shows side by side. v-snap's peer range keeps to Vitest 5, and a
        // change to it in Vitest would show in the UI, not in a run's result.
        await recordArtifact(task, {
            type: 'internal:toMatchScreenshot',
            kind: 'visual-regression',
            message,
            attachments: verdict.images.map((image) => ({ ...image, contentType: 'image/png' })),
        });
    }
    throw new Error(message);
}
