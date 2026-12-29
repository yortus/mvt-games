import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many times one pendulum swings across while the other swings down. */
export type Rhythm = readonly [across: number, down: number];
export const RHYTHMS: readonly Rhythm[] = [[1, 1], [1, 2], [2, 3], [3, 4], [3, 5]];
/** The most that the swings can be out of tune, in swings. */
export const MAX_DETUNE = 0.06;

export const PEN_COUNT = 2;
/** How many short lines each pen's path is made of. */
export const LINES_PER_PEN = 7200;

/**
 * Two pens, each hung from a pendulum that swings across and one that swings
 * down. The swings die away, so each pen winds inward. Once the drawing is
 * finished it rests, then fades, and the pens swing again another way. A
 * change to the swings redraws all that has been drawn so far.
 */
export interface TwoPensModel {
    /** Each pen's path, as x and y from -1 to 1. A path has one point more than `LINES_PER_PEN`. */
    readonly paths: readonly Float32Array[];
    /** Changes whenever the paths do. */
    readonly version: number;
    /** How many of each path's lines have been drawn. */
    readonly drawnLines: number;
    /** How much of the ink is left, from 1 to 0 as the sheet clears. */
    readonly ink: number;
    rhythm: Rhythm;
    /** How far the second of the two speeds is from its whole number. */
    detune: number;
    /** Clears the sheet, and swings the pens another way. */
    readonly swingAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TwoPensModelOptions {
    readonly random: Random;
    /** How long the pens have swung for already, in milliseconds. Defaults to 0. */
    readonly swungMs?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTwoPensModel({ random, swungMs: startMs = 0 }: TwoPensModelOptions): TwoPensModel {
    const paths = Array.from({ length: PEN_COUNT }, () => new Float32Array((LINES_PER_PEN + 1) * 2));
    let rhythm = RHYTHMS[2];
    let detune = 0;
    // Where in its swing each pendulum starts, and a small sway of the table that they all stand on
    let acrossStart = 0;
    let downStart = 0;
    let swayStart = 0;
    let swayReach = 0;
    let version = 0;
    let phase: 'drawing' | 'resting' | 'clearing' = 'drawing';
    let swungMs = startMs;
    let restMs = 0;
    let ink = 1;
    chooseSwings();

    const model: TwoPensModel = {
        paths,
        get version() {
            return version;
        },
        get drawnLines() {
            return Math.min(LINES_PER_PEN, Math.floor((swungMs / DRAW_MS) * LINES_PER_PEN));
        },
        get ink() {
            return ink;
        },
        get rhythm() {
            return rhythm;
        },
        set rhythm(value) {
            rhythm = value;
            tracePaths();
        },
        get detune() {
            return detune;
        },
        set detune(value) {
            detune = value;
            // The visitor has only just begun to look at it
            if (phase === 'resting') restMs = REST_MS;
            tracePaths();
        },

        swingAgain() {
            phase = 'clearing';
        },

        update(deltaMs) {
            switch (phase) {
                case 'drawing':
                    swungMs += deltaMs;
                    if (swungMs < DRAW_MS) return;
                    phase = 'resting';
                    restMs = REST_MS;
                    return;
                case 'resting':
                    restMs -= deltaMs;
                    if (restMs > 0) return;
                    phase = 'clearing';
                    return;
                case 'clearing':
                    ink = Math.max(0, ink - deltaMs / CLEAR_MS);
                    if (ink > 0) return;
                    ink = 1;
                    swungMs = 0;
                    phase = 'drawing';
                    rhythm = RHYTHMS[random.nextIndex(RHYTHMS.length)];
                    chooseSwings();
            }
        },
    };
    return model;

    function chooseSwings(): void {
        acrossStart = random.between(0, 2 * Math.PI);
        downStart = acrossStart + random.between(0.25, 1.3);
        swayStart = random.between(0, 2 * Math.PI);
        swayReach = random.between(0.1, 0.3);
        detune = random.between(0.004, 0.025) * (random.next() < 0.5 ? -1 : 1);
        tracePaths();
    }

    function tracePaths(): void {
        version++;
        const [across, down] = rhythm;
        // Pens that swing fewer times in each round of the pattern go round it more often, so every drawing has about as many lines
        const rounds = ROUNDS / Math.sqrt(across * down);
        for (let pen = 0; pen < PEN_COUNT; pen++) {
            const path = paths[pen];
            const lag = pen * PEN_LAG;
            const reach = 1 - pen * 0.14;
            for (let i = 0; i <= LINES_PER_PEN; i++) {
                const part = i / LINES_PER_PEN;
                const turn = part * rounds * 2 * Math.PI;
                const left = reach * Math.exp(-FADE * part);
                const sway = swayReach * Math.sin(turn * (across + detune * 2) + swayStart + lag);
                path[i * 2] = left * ((1 - swayReach) * Math.sin(turn * across + acrossStart + lag) + sway);
                path[i * 2 + 1] = left * Math.sin(turn * (down + detune) + downStart - lag);
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DRAW_MS = 48_000;
const REST_MS = 14_000;
const CLEAR_MS = 1400;
/** How many times the pens go round the simplest pattern. */
const ROUNDS = 86;
/** How much the swings die away by the end. */
const FADE = 1.9;
/** How far the second pen is behind the first, in radians. */
const PEN_LAG = 0.42;
