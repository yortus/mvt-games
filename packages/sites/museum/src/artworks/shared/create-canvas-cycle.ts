// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The life of a painting that paints itself: it's painted, it rests so that
 * the visitor can look at it, it's wiped off, and a new one starts. A model
 * owns one, and advances it in its own `update`.
 */
export interface CanvasCycle {
    /** How much of the painting is done, from 0 to 1. */
    readonly progress: number;
    /** How much of the paint is still there, from 0 to 1. It drops only as the canvas is wiped. */
    readonly strength: number;
    /** Wipes the canvas now, and starts a new painting. */
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CanvasCycleOptions {
    /** How long the painting takes, and how long it rests once it's done. */
    readonly paintSeconds: number;
    readonly restSeconds: number;
    /** How much is already done at the start, so that a visitor never walks up to a row of blank canvases. */
    readonly startProgress?: number;
    /** Prepares the next painting. It's called once the canvas is blank, and not for the first one. */
    readonly onBlank: () => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCanvasCycle({ paintSeconds, restSeconds, startProgress = 0.35, onBlank }: CanvasCycleOptions): CanvasCycle {
    let progress = startProgress;
    let strength = 1;
    let restedSeconds = 0;
    let isWiping = false;

    return {
        get progress() {
            return progress;
        },
        get strength() {
            return strength;
        },
        startNew() {
            isWiping = true;
        },

        update(deltaMs) {
            const deltaSeconds = deltaMs / 1000;
            if (isWiping) {
                strength = Math.max(0, strength - deltaSeconds / WIPE_SECONDS);
                if (strength > 0) return;
                isWiping = false;
                strength = 1;
                progress = 0;
                restedSeconds = 0;
                onBlank();
                return;
            }
            progress = Math.min(1, progress + deltaSeconds / paintSeconds);
            if (progress < 1) return;
            restedSeconds += deltaSeconds;
            if (restedSeconds >= restSeconds) isWiping = true;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WIPE_SECONDS = 1.2;
