import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An eye that blinks every few seconds. A model owns one, and advances it in its own `update`. */
export interface BlinkCycle {
    /** How far the lids have closed, from 0 for wide open to 1. */
    readonly closed: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BlinkCycleOptions {
    readonly random: Random;
    /** How long a blink takes, from open to open. */
    readonly blinkMs: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBlinkCycle({ random, blinkMs }: BlinkCycleOptions): BlinkCycle {
    /** How long until the next blink starts, or how long ago it did, for less than 0. */
    let waitMs = random.between(LEAST_WAIT_MS, MOST_WAIT_MS);
    return {
        get closed() {
            return waitMs >= 0 ? 0 : Math.sin((Math.min(1, -waitMs / blinkMs)) * Math.PI) ** 2;
        },

        update(deltaMs) {
            waitMs -= deltaMs;
            if (waitMs <= -blinkMs) waitMs = random.between(LEAST_WAIT_MS, MOST_WAIT_MS);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LEAST_WAIT_MS = 1800;
const MOST_WAIT_MS = 6000;
