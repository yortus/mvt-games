// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Spreads out the making of labels, signs and pictures. Each takes a few
 * milliseconds to draw and to send to the graphics card, and a new room has
 * dozens. Made together, they would hold up the visitor's first step into it.
 */
export interface BuildPacer {
    /** Returns whether there's time to make one more in this frame. A `true` takes up that time, so make it at once. */
    readonly takeTurn: () => boolean;
    readonly startFrame: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a pacer that has time for `perFrame` in each frame. */
export function createBuildPacer(perFrame: number): BuildPacer {
    let left = perFrame;
    return {
        takeTurn() {
            if (left < 1) return false;
            left--;
            return true;
        },
        startFrame() {
            left = perFrame;
        },
    };
}
