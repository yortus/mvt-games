import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type BatikDye = 'indigo' | 'madder' | 'weld';
export const BATIK_DYES: readonly BatikDye[] = ['indigo', 'madder', 'weld'];
export const MAX_FOLDS = 16;

/**
 * A cloth that is folded and turned inside out again and again. How far it's
 * moved along between folds decides the pattern, and that drifts slowly, so
 * the pattern never stops changing.
 */
export interface BatikModel {
    /** How far the cloth is moved along between folds, as a point on the plane. */
    readonly shiftX: number;
    readonly shiftY: number;
    /** How many times it's folded. Part of a fold counts, so the pattern changes smoothly. */
    folds: number;
    dye: BatikDye;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BatikModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBatikModel({ random }: BatikModelOptions): BatikModel {
    let drift = random.between(0, 2 * Math.PI);
    return {
        get shiftX() {
            return -0.78 + 0.1 * Math.cos(drift);
        },
        get shiftY() {
            return -0.72 + 0.1 * Math.sin(2 * drift);
        },
        folds: 11,
        dye: 'indigo',
        update(deltaMs) {
            drift = (drift + (deltaMs / DRIFT_MS) * 2 * Math.PI) % (2 * Math.PI);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DRIFT_MS = 240_000;
