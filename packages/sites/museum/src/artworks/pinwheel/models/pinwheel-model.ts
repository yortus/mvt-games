import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many answers the equation can have. */
export const ANSWER_COUNTS: readonly number[] = [3, 4, 5, 6];

/**
 * Newton's method for the equation z to the power of `answerCount` = 1, with
 * every step twisted a little to one side. The twist sways to and fro by
 * itself. Once the visitor sets it, it stays put for a while, and then sways
 * on from there. The whole picture turns, and the visitor can turn it.
 */
export interface PinwheelModel {
    answerCount: number;
    /** How far each step is twisted, where 0 isn't at all. */
    readonly twist: number;
    /** How far the picture has turned, in radians, clockwise. */
    readonly turn: number;
    readonly twistTo: (twist: number) => void;
    /** Holds the picture still, for the visitor to turn. */
    readonly hold: () => void;
    readonly turnBy: (radians: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PinwheelModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createPinwheelModel({ random }: PinwheelModelOptions): PinwheelModel {
    /** Where the twist is in its sway, in radians. */
    let sway = random.between(0.4, Math.PI - 0.4);
    // What the visitor has added to the sway, which wears off
    let extraTwist = 0;
    let restMs = 0;
    let turn = random.between(0, 2 * Math.PI);
    let spin = SPIN;
    let isHeld = false;

    const model: PinwheelModel = {
        answerCount: 5,
        get twist() {
            return SWAY_TWIST * Math.sin(sway) + extraTwist;
        },
        get turn() {
            return turn;
        },

        twistTo(twist) {
            extraTwist = twist - SWAY_TWIST * Math.sin(sway);
            restMs = REST_MS;
        },

        hold() {
            isHeld = true;
            spin = 0;
        },

        turnBy(radians) {
            turn += radians;
        },

        release() {
            isHeld = false;
        },

        update(deltaMs) {
            if (!isHeld) {
                // It picks up speed again gently
                spin += (SPIN - spin) * (1 - Math.exp(-deltaMs / SPIN_UP_MS));
                turn += spin * deltaMs;
            }
            const restedMs = Math.min(restMs, deltaMs);
            restMs -= restedMs;
            const swayMs = deltaMs - restedMs;
            sway = (sway + (swayMs / SWAY_MS) * 2 * Math.PI) % (2 * Math.PI);
            extraTwist *= Math.exp(-swayMs / WEAR_OFF_MS);
        },
    };
    return model;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SWAY_TWIST = 0.42;
const SWAY_MS = 48_000;
const REST_MS = 12_000;
const WEAR_OFF_MS = 8000;
/** How fast it turns, in radians a millisecond, and how long it takes to get there. */
const SPIN = (2 * Math.PI) / 120_000;
const SPIN_UP_MS = 1500;
