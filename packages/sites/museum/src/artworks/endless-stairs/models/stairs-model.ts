import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A ball that hops round a ring of stairs, each a little higher than the
 * last, and yet never gets any higher. Each stair has a note of its own, a
 * semitone above the one before it, and that never gets any higher either.
 */
export interface StairsModel {
    /** The stair that the ball is on, or on its way to, from 0 up to `STEP_COUNT`. */
    readonly step: number;
    /** The stair that it left. */
    readonly lastStep: number;
    /** How much of its hop it has made, from 0 to 1. It's 1 while it rests on a stair. */
    readonly hop: number;
    /** How many times it has landed on a stair. */
    readonly landingCount: number;
    /** Whether it goes up the stairs, or down. */
    isClimbing: boolean;
    /** How many stairs it climbs a minute. */
    stepsPerMinute: number;
    /** Sends it straight to a stair, from which it goes on. */
    readonly hopTo: (step: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StairsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the stairs, with the ball resting on one of them, about to climb. */
export function createStairsModel({ random }: StairsModelOptions): StairsModel {
    let step = random.nextIndex(STEP_COUNT);
    let lastStep = step;
    let landingCount = 0;
    let isClimbing = true;
    let stepsPerMinute = 82;
    /** How long it is since it set off on its last hop, as a share of the time between two hops. */
    let beat = 0.9;
    let hop = 1;

    return {
        get step() {
            return step;
        },
        get lastStep() {
            return lastStep;
        },
        get hop() {
            return hop;
        },
        get landingCount() {
            return landingCount;
        },
        get isClimbing() {
            return isClimbing;
        },
        set isClimbing(value) {
            isClimbing = value;
        },
        get stepsPerMinute() {
            return stepsPerMinute;
        },
        set stepsPerMinute(value) {
            stepsPerMinute = value;
        },
        hopTo(next) {
            setOff(next);
        },
        update(deltaMs) {
            beat += (deltaMs / 60_000) * stepsPerMinute;
            const wasInTheAir = hop < 1;
            hop = Math.min(1, beat / HOP_SHARE);
            if (wasInTheAir && hop === 1) landingCount++;
            if (beat >= 1) setOff((step + (isClimbing ? 1 : STEP_COUNT - 1)) % STEP_COUNT);
        },
    };

    function setOff(next: number): void {
        lastStep = step;
        step = next;
        beat = 0;
        hop = 0;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How many stairs there are, one for each semitone of an octave. */
export const STEP_COUNT = 12;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much of the time between two hops the ball is in the air. */
const HOP_SHARE = 0.45;
