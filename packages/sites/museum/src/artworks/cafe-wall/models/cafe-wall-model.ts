import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many rows of tiles the wall has. */
export const ROW_COUNT = 9;

/**
 * A wall of dark and pale tiles, in level rows. Each row is shifted along
 * from the last, one way and then the other. The shift sways slowly to and
 * fro. Once the visitor sets it, it stays put for a while.
 */
export interface CafeWallModel {
    /** How bright the mortar is, from 0 for the dark tiles' colour to 1 for the pale ones'. */
    mortar: number;
    /** How far a row is shifted from the last, from -0.5 to 0.5 of a tile. */
    readonly shift: number;
    /** The line of mortar that the ruler lies along, counted from the top of the wall, or undefined while it's put away. */
    readonly ruledLine: number | undefined;
    readonly shiftTo: (shift: number) => void;
    readonly layRuler: (line: number) => void;
    /** Stops holding the ruler, which stays there for a moment. */
    readonly releaseRuler: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CafeWallModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCafeWallModel({ random }: CafeWallModelOptions): CafeWallModel {
    /** Where the shift is in its sway, in radians. */
    let sway = random.between(0.3, 0.8) * Math.PI;
    // What the visitor has added to the sway, which wears off
    let extraShift = 0;
    let restMs = 0;
    let ruledLine: number | undefined;
    let isRulerHeld = false;
    let rulerMs = 0;

    const model: CafeWallModel = {
        mortar: 0.5,
        get shift() {
            return MOST_SHIFT * Math.sin(sway) + extraShift;
        },
        get ruledLine() {
            return ruledLine;
        },

        shiftTo(shift) {
            extraShift = shift - MOST_SHIFT * Math.sin(sway);
            restMs = REST_MS;
        },

        layRuler(line) {
            // Between two rows, never along the edge of the wall
            ruledLine = Math.max(1, Math.min(ROW_COUNT - 1, Math.round(line)));
            isRulerHeld = true;
            rulerMs = RULER_MS;
        },

        releaseRuler() {
            isRulerHeld = false;
        },

        update(deltaMs) {
            const restedMs = Math.min(restMs, deltaMs);
            restMs -= restedMs;
            const swayMs = deltaMs - restedMs;
            sway = (sway + (swayMs / SWAY_MS) * 2 * Math.PI) % (2 * Math.PI);
            extraShift *= Math.exp(-swayMs / WEAR_OFF_MS);
            if (isRulerHeld || ruledLine === undefined) return;
            rulerMs -= deltaMs;
            if (rulerMs <= 0) ruledLine = undefined;
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MOST_SHIFT = 0.42;
const SWAY_MS = 56_000;
const REST_MS = 15_000;
const WEAR_OFF_MS = 6000;
const RULER_MS = 5000;
