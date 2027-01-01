import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The plain tiles under the stars: octagons and squares, or twelve-sided tiles, hexagons and squares, or hexagons alone. */
export type StarTiling = 'octagons' | 'dodecagons' | 'hexagons';
export const STAR_TILINGS: readonly StarTiling[] = ['octagons', 'dodecagons', 'hexagons'];

/** The angle between a line and the edge that it starts from, in radians. */
export const MIN_ANGLE = 0.42;
export const MAX_ANGLE = 1.36;

/**
 * The lines of a star pattern. Two leave the middle of every tile's edge on
 * each side, at `angle` to it. The angle sways by itself. Once the visitor
 * sets it, it stays put for a while, and then sways on from there.
 */
export interface StarsModel {
    tiling: StarTiling;
    angle: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StarsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createStarsModel({ random }: StarsModelOptions): StarsModel {
    /** Where the angle is in its sway, in radians. */
    let sway = random.between(0, 2 * Math.PI);
    let restMs = 0;

    return {
        tiling: STAR_TILINGS[random.nextIndex(2)],
        get angle() {
            return MIDDLE_ANGLE - ANGLE_REACH * Math.cos(sway);
        },
        set angle(value) {
            // Sets it on the half of the sway that it's on now, so that it carries on the same way
            const part = Math.acos(Math.max(-1, Math.min(1, (MIDDLE_ANGLE - value) / ANGLE_REACH)));
            sway = sway < Math.PI ? part : 2 * Math.PI - part;
            restMs = REST_MS;
        },
        update(deltaMs) {
            const restedMs = Math.min(restMs, deltaMs);
            restMs -= restedMs;
            sway = (sway + ((deltaMs - restedMs) / SWAY_MS) * 2 * Math.PI) % (2 * Math.PI);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MIDDLE_ANGLE = (MIN_ANGLE + MAX_ANGLE) / 2;
const ANGLE_REACH = (MAX_ANGLE - MIN_ANGLE) / 2;
const SWAY_MS = 40_000;
const REST_MS = 12_000;
