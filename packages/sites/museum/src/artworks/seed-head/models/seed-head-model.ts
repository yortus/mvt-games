import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The most seeds that the head holds. */
export const SEED_COUNT = 1100;
/** The angle that leaves no gaps, in degrees, and the angles that the visitor can choose between. */
export const GOLDEN_ANGLE = 180 * (3 - Math.sqrt(5));
export const MIN_ANGLE = 136;
export const MAX_ANGLE = 139;
/** How many spirals can be picked out in colour. 0 picks out none. */
export const SPIRAL_COUNTS: readonly number[] = [0, 21, 34, 55];

/**
 * A seed head that grows from the middle. Each new seed is turned from the
 * last by one angle, and pushes the older ones out. The angle strays from
 * the golden one for a while now and then, to show what happens.
 */
export interface SeedHeadModel {
    /** The angle from one seed to the next, in degrees. Once it's set, it stays put for a while. */
    angle: number;
    /** How many of the spirals are picked out in colour, one of `SPIRAL_COUNTS`. */
    spiralCount: number;
    /** How far the next seed is out of the middle, from 0 to 1. */
    readonly nextSeed: number;
    /** How many seeds have come up before it. It starts again from 0 after `FULL_ROUND`, when the head has turned a whole number of times. */
    readonly seedsPassed: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SeedHeadModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSeedHeadModel({ random }: SeedHeadModelOptions): SeedHeadModel {
    let angle = GOLDEN_ANGLE;
    let from = angle;
    let to = angle;
    let moveMs = 0;
    let restMs = random.between(9000, 14_000);
    let grown = random.nextIndex(400);
    return {
        spiralCount: 34,
        get angle() {
            return angle;
        },
        set angle(value) {
            angle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, value));
            moveMs = 0;
            restMs = LONG_REST_MS;
        },
        get nextSeed() {
            return grown % 1;
        },
        get seedsPassed() {
            return Math.floor(grown);
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            grown = (grown + deltaMs / SEED_MS) % FULL_ROUND;
            if (moveMs > 0) {
                moveMs = Math.max(0, moveMs - deltaMs);
                const part = 1 - moveMs / MOVE_MS;
                angle = from + (to - from) * part * part * (3 - 2 * part);
                return;
            }
            restMs -= deltaMs;
            if (restMs > 0) return;
            // Away from the golden angle, and then back to it
            const isGolden = Math.abs(angle - GOLDEN_ANGLE) < 1e-6;
            from = angle;
            to = isGolden ? GOLDEN_ANGLE + (random.next() < 0.5 ? -1 : 1) * random.between(0.25, 1.1) : GOLDEN_ANGLE;
            moveMs = MOVE_MS;
            restMs = isGolden ? 5000 : random.between(12_000, 18_000);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long it takes for one more seed to come up. */
const SEED_MS = 900;
const MOVE_MS = 9000;
const LONG_REST_MS = 25_000;
/** After this many seeds, the count starts again, long before it's too large for a shader to tell one seed from the next. */
const FULL_ROUND = 21_420;
