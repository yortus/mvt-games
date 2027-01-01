import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Whether the mill is only an outline against the sky, or lit well enough to show which way it faces. */
export type MillLight = 'silhouette' | 'facing-toward' | 'facing-away';

export const MILL_LIGHTS: readonly MillLight[] = ['silhouette', 'facing-toward', 'facing-away'];

/** A windmill at dusk, seen partly from the side. The picture of its sails is the same whichever way it faces. */
export interface WindmillModel {
    light: MillLight;
    /** How hard the wind blows, from 0 for still air. The sails take a moment to follow it. */
    wind: number;
    /** How far the sails have turned, in radians. */
    readonly turn: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface WindmillModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createWindmillModel({ random }: WindmillModelOptions): WindmillModel {
    let turn = random.between(0, Math.PI / 2);
    let speed = 0.5;
    const model: WindmillModel = {
        light: 'silhouette',
        wind: 0.5,
        get turn() {
            return turn;
        },

        update(deltaMs) {
            speed += (model.wind - speed) * (1 - Math.exp(-deltaMs / FOLLOW_MS));
            turn = (turn + deltaMs * speed * FASTEST) % (2 * Math.PI);
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** In radians a millisecond, for a wind of 1. */
const FASTEST = (2 * Math.PI) / 4500;
const FOLLOW_MS = 1600;
