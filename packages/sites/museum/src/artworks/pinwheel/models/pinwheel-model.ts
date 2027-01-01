import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many answers the equation can have. */
export const ANSWER_COUNTS: readonly number[] = [3, 4, 5, 6];

/** The most answers that there can be. */
export const MOST_ANSWERS = 6;

/**
 * Newton's method for an equation with a few answers, with every step
 * twisted a little to one side. The answers start evenly round a circle, one
 * unit from the middle, as those of z to the power of `answerCount` = 1 are.
 * The visitor can move them, and after a while they go back there.
 *
 * The twist sways to and fro by itself. Once the visitor sets it, it stays
 * put for a while, and then sways on from there. The whole picture turns, and
 * the visitor can turn it.
 */
export interface PinwheelModel {
    /** How many answers there are. To change it puts them all back round the circle. */
    answerCount: number;
    /** Where each answer is, as x and y one after another, before the picture is turned. Those past `answerCount` don't count. */
    readonly answers: Float32Array;
    /** How far each step is twisted, where 0 isn't at all. */
    readonly twist: number;
    /** How far the picture has turned, in radians, clockwise. */
    readonly turn: number;
    readonly twistTo: (twist: number) => void;
    /** Holds the picture still, for the visitor to turn. */
    readonly hold: () => void;
    readonly turnBy: (radians: number) => void;
    /** Moves an answer to a place, before the picture is turned. */
    readonly moveAnswerTo: (answer: number, x: number, y: number) => void;
    /** Stops holding the picture, and any answer that was moved. */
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
    let answerCount = 5;
    const answers = new Float32Array(MOST_ANSWERS * 2);
    /** How long the answers stay where the visitor left them. */
    let strayMs = 0;
    putAnswersBack();

    const model: PinwheelModel = {
        get answerCount() {
            return answerCount;
        },
        set answerCount(value) {
            answerCount = value;
            putAnswersBack();
        },
        answers,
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

        moveAnswerTo(answer, x, y) {
            // No further than the edge of the picture
            const far = Math.hypot(x, y);
            const share = far > FARTHEST_ANSWER ? FARTHEST_ANSWER / far : 1;
            answers[answer * 2] = x * share;
            answers[answer * 2 + 1] = y * share;
            strayMs = STRAY_MS;
        },

        release() {
            isHeld = false;
        },

        update(deltaMs) {
            if (!isHeld) {
                // It picks up speed again gently
                spin += (SPIN - spin) * (1 - Math.exp(-deltaMs / SPIN_UP_MS));
                turn += spin * deltaMs;
                const strayedMs = Math.min(strayMs, deltaMs);
                strayMs -= strayedMs;
                drawAnswersBack(deltaMs - strayedMs);
            }
            const restedMs = Math.min(restMs, deltaMs);
            restMs -= restedMs;
            const swayMs = deltaMs - restedMs;
            sway = (sway + (swayMs / SWAY_MS) * 2 * Math.PI) % (2 * Math.PI);
            extraTwist *= Math.exp(-swayMs / WEAR_OFF_MS);
        },
    };
    return model;

    function putAnswersBack(): void {
        for (let i = 0; i < answerCount; i++) {
            answers[i * 2] = Math.cos((i / answerCount) * 2 * Math.PI);
            answers[i * 2 + 1] = Math.sin((i / answerCount) * 2 * Math.PI);
        }
        strayMs = 0;
    }

    /** Moves every answer part of the way back to the circle. */
    function drawAnswersBack(ms: number): void {
        if (ms === 0) return;
        const share = 1 - Math.exp(-ms / WEAR_OFF_MS);
        for (let i = 0; i < answerCount; i++) {
            answers[i * 2] += (Math.cos((i / answerCount) * 2 * Math.PI) - answers[i * 2]) * share;
            answers[i * 2 + 1] += (Math.sin((i / answerCount) * 2 * Math.PI) - answers[i * 2 + 1]) * share;
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SWAY_TWIST = 0.42;
const SWAY_MS = 48_000;
const REST_MS = 12_000;
const WEAR_OFF_MS = 8000;
/** How long the answers stay where the visitor left them, and the farthest from the middle that they go. */
const STRAY_MS = 40_000;
const FARTHEST_ANSWER = 1.4;
/** How fast it turns, in radians a millisecond, and how long it takes to get there. */
const SPIN = (2 * Math.PI) / 120_000;
const SPIN_UP_MS = 1500;
