import type { Random } from '@mvtjs/game-kit/random';
import { createBlinkCycle } from '../../shared';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An eye that looks about, and blinks. */
export interface StretchedEyeModel {
    /** How wide the pupil is, from 0 for a point to 1. */
    pupil: number;
    /** How far the lids have closed, from 0 to 1. */
    readonly closed: number;
    /** Which way it looks, from -1 to 1 across and up. 0 is straight at whoever stands in the right place. */
    readonly gazeX: number;
    readonly gazeY: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StretchedEyeModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createStretchedEyeModel({ random }: StretchedEyeModelOptions): StretchedEyeModel {
    const blinks = createBlinkCycle({ random, blinkMs: 320 });
    let gazeX = 0;
    let gazeY = 0;
    // Where it looks next. It gets there in a moment
    let nextX = 0;
    let nextY = 0;
    let restMs = LEAST_REST_MS;
    const model: StretchedEyeModel = {
        pupil: 0.45,
        get closed() {
            return blinks.closed;
        },
        get gazeX() {
            return gazeX;
        },
        get gazeY() {
            return gazeY;
        },

        update(deltaMs) {
            blinks.update(deltaMs);
            restMs -= deltaMs;
            if (restMs <= 0) {
                // It looks straight at the visitor about half of the time
                const isStraight = random.next() < 0.5;
                nextX = isStraight ? 0 : random.between(-1, 1);
                nextY = isStraight ? 0 : random.between(-0.6, 0.6);
                restMs = random.between(LEAST_REST_MS, MOST_REST_MS);
            }
            const share = 1 - Math.exp(-deltaMs / GLANCE_MS);
            gazeX += (nextX - gazeX) * share;
            gazeY += (nextY - gazeY) * share;
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LEAST_REST_MS = 900;
const MOST_REST_MS = 3600;
const GLANCE_MS = 60;
