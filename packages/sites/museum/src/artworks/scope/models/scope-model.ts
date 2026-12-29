import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The notes are numbered from 1 to this. */
export const HIGHEST_NOTE = 5;

/**
 * An oscilloscope's spot, which one note moves from side to side, and
 * another up and down. The two make a figure. If they're a little out of
 * tune, one slips behind the other, and the figure turns over.
 */
export interface ScopeModel {
    /** How many times the spot goes from side to side, and up and down, in one round of the figure. */
    across: number;
    up: number;
    /** How far out of tune they are, from 0 to 1. */
    detune: number;
    /** How far one note has slipped behind the other, in radians. */
    readonly slip: number;
    /** Turns the figure by hand, by `radians` of slip. */
    readonly turnBy: (radians: number) => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ScopeModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createScopeModel({ random }: ScopeModelOptions): ScopeModel {
    // Two notes that are close, but not the same, make the best knots
    const start = random.nextIndex(STARTS.length);
    let [across, up] = STARTS[start];
    let detune = 0.3;
    let slip = random.between(0.4, 1.2);

    return {
        get across() {
            return across;
        },
        set across(value) {
            across = value;
        },
        get up() {
            return up;
        },
        set up(value) {
            up = value;
        },
        get detune() {
            return detune;
        },
        set detune(value) {
            detune = value;
        },
        get slip() {
            return slip;
        },
        turnBy(radians) {
            slip = wrap(slip + radians);
        },
        update(deltaMs) {
            slip = wrap(slip + (deltaMs / 1000) * detune * MOST_SLIP_PER_SECOND);
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STARTS: readonly (readonly [across: number, up: number])[] = [[2, 3], [3, 4], [3, 5], [4, 5]];
const MOST_SLIP_PER_SECOND = 2.2;

function wrap(angle: number): number {
    const round = 2 * Math.PI;
    return ((angle % round) + round) % round;
}
