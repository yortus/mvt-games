// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Decides how sharply to draw the museum, so that it moves smoothly on a
 * device that can't draw it at full sharpness in time. It times the frames.
 * While most of them are late, it draws fewer pixels, a step at a time. If
 * that doesn't help, as when the browser itself holds the page to 30 frames
 * a second, it goes back a step and leaves it there. It never goes back up
 * otherwise, so the picture doesn't keep changing.
 */
export interface SharpnessViewModel {
    /** The share of the full sharpness to draw at, along each side of the view: 1, or one of `SHARPNESS_STEPS`. */
    readonly share: number;
    /** Times a frame. */
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The shares of the full sharpness that it goes down through. */
export const SHARPNESS_STEPS: readonly number[] = [1, 0.75, 0.55];
/** How many frames it times before each decision. That's about a second and a half, so a pause as something loads doesn't count for much. */
export const FRAMES_TO_TIME = 90;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSharpnessViewModel(): SharpnessViewModel {
    const frames = new Float32Array(FRAMES_TO_TIME);
    let frameCount = 0;
    let step = 0;
    let isSettled = false;
    /** How long most frames took before the last step down, or 0 before the first. */
    let msBefore = 0;
    return {
        get share() {
            return SHARPNESS_STEPS[step];
        },
        update(deltaMs) {
            if (isSettled || deltaMs === 0) return;
            frames[frameCount++] = deltaMs;
            if (frameCount < FRAMES_TO_TIME) return;
            frameCount = 0;
            frames.sort();
            decide(frames[FRAMES_TO_TIME / 2]);
        },
    };

    function decide(ms: number): void {
        // A frame is never reported as longer than the page's longest step, so there's no telling whether one that long got better
        if (msBefore > 0 && ms > msBefore * LEAST_HELP && ms < LONGEST_KNOWN_MS) {
            step--;
            isSettled = true;
            return;
        }
        msBefore = 0;
        if (ms <= LATE_MS) return;
        if (step === SHARPNESS_STEPS.length - 1) {
            isSettled = true;
            return;
        }
        step++;
        msBefore = ms;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A frame that takes longer than this is late, on a screen that shows 60 a second. */
const LATE_MS = 21;
/** A step down that leaves frames more than this share as long as they were hasn't helped. */
const LEAST_HELP = 0.92;
const LONGEST_KNOWN_MS = 45;
