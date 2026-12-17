import type { CanvasImage } from './canvas-drawing';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What a test function does with the views that its tests pose: how it
 * recognises one, prepares it, draws it and disposes of it. `V` is the view's
 * type, and `O` is the type of its tests' options.
 */
export interface CanvasTestDefinition<V = unknown, O = object> {
    /** What to call a view in messages, with its article, such as `'a sketch'`. */
    readonly viewName: string;
    /** Returns whether a value that a pose returned is a view that this definition can draw. */
    readonly isView: (value: unknown) => boolean;
    /** Runs before each test's pose, with the test's options, such as to set the defaults that textures are made with. */
    readonly beforePose?: (options: O) => void;
    /** Prepares a view after its pose returns it, and before its image is taken. */
    readonly prepare?: (view: V) => void;
    /**
     * Draws the prepared view within the size budget, and returns its image,
     * or the canvas that it drew on, which v-snap reads. `fitImage` works out
     * how an image fits the budget, and `readCanvas` reads a canvas.
     */
    readonly draw: (view: V, options: O & { readonly maxPixels: number }) => DrawnImage | Promise<DrawnImage>;
    /** Disposes of the view after its image is taken. Without it, the view is left as it is. */
    readonly dispose?: (view: V) => void;
    /** Something to check, which the message for a blank image includes, such as whether a camera looks at the view. */
    readonly blankHint?: string;
}

/** What a definition's `draw` returns: an image, or the canvas that it drew on. */
export type DrawnImage = CanvasImage | HTMLCanvasElement | OffscreenCanvas;
