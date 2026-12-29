import type { Random } from '@mvtjs/game-kit/random';
import { createBlinkCycle } from '../../shared';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A portrait of a cat, made of tiles. The cat blinks, and looks from side to side. */
export interface BlockPortraitModel {
    /** How many tiles cross the picture. */
    tilesAcross: number;
    /** How far away the picture has moved, from 0 for right here to 1. */
    distance: number;
    /** How far the cat's eyes have closed, from 0 to 1. */
    readonly closed: number;
    /** Which way the cat looks, from -1 for the left to 1. */
    readonly gaze: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BlockPortraitModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBlockPortraitModel({ random }: BlockPortraitModelOptions): BlockPortraitModel {
    const blinks = createBlinkCycle({ random, blinkMs: 420 });
    let gazeMs = random.between(0, GAZE_MS);
    const model: BlockPortraitModel = {
        tilesAcross: 22,
        distance: 0,
        get closed() {
            return blinks.closed;
        },
        get gaze() {
            const turn = (gazeMs / GAZE_MS) * 2 * Math.PI;
            return Math.tanh(2.5 * Math.sin(turn) + Math.sin(3 * turn));
        },

        update(deltaMs) {
            blinks.update(deltaMs);
            gazeMs = (gazeMs + deltaMs) % GAZE_MS;
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const GAZE_MS = 23_000;
