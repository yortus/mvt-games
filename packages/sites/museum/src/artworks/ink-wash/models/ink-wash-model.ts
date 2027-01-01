import type { Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle } from '../../shared';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A scroll of hills in ink, which goes on for as long as it's unrolled. It's 1 high, and lengths are shares of that. */
export interface InkWashModel {
    /** How far along the scroll the left edge of the picture is. */
    readonly place: number;
    /** How much of the picture is painted, from 0 to 1. */
    readonly progress: number;
    /** How much of the ink is still there, from 0 to 1. */
    readonly strength: number;
    /** Chooses the hills. */
    readonly seed: number;
    /** How much mist lies between the ridges, from 0 to 1. */
    mist: number;
    /** Takes hold of the scroll, so that it stops, and lets go of it again. */
    isHeld: boolean;
    /** Pulls the scroll along by a length. */
    readonly pull: (distance: number) => void;
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface InkWashModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createInkWashModel({ random }: InkWashModelOptions): InkWashModel {
    let place = 0;
    let speed = UNROLL_SPEED;
    /** How far it has been pulled since the last update. */
    let pulled = 0;
    let isHeld = false;
    let mist = 0.5;
    let seed = random.between(0, 100);
    const cycle = createCanvasCycle({
        paintSeconds: 26, restSeconds: 150, startProgress: 0.6,
        onBlank: () => { seed = random.between(0, 100); },
    });

    return {
        get place() {
            return place;
        },
        get progress() {
            return cycle.progress;
        },
        get strength() {
            return cycle.strength;
        },
        get seed() {
            return seed;
        },
        get mist() {
            return mist;
        },
        set mist(value) {
            mist = value;
        },
        get isHeld() {
            return isHeld;
        },
        set isHeld(value) {
            isHeld = value;
        },

        pull(distance) {
            place += distance;
            pulled += distance;
        },

        startNew: cycle.startNew,

        update(deltaMs) {
            if (deltaMs === 0) return;
            const deltaSeconds = deltaMs / 1000;
            cycle.update(deltaMs);
            if (isHeld) {
                // It keeps the speed of the hand, so that it runs on a little when it's released
                speed += (pulled / deltaSeconds - speed) * Math.min(1, deltaSeconds * 12);
            }
            else {
                speed += (UNROLL_SPEED - speed) * (1 - Math.exp(-deltaSeconds * 1.6));
                place += speed * deltaSeconds;
            }
            pulled = 0;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How fast it unrolls by itself: hardly at all. */
const UNROLL_SPEED = 0.010;
