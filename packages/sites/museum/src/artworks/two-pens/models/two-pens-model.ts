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
 *
 * The visitor can pull the first pen aside and release it. It swings from
 * there, with whatever speed it was moving at, and the second pen follows.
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
    /** Where each pen is now, as x and y from -1 to 1, one pen after another. */
    readonly pens: Float32Array;
    /** Whether the pens are over the paper: drawing, or in the visitor's hand. */
    readonly arePensOut: boolean;
    rhythm: Rhythm;
    /** How far the second of the two speeds is from its whole number. */
    detune: number;
    /** Clears the sheet, and swings the pens another way. */
    readonly swingAgain: () => void;
    /** Holds the first pen at a place, from -1 to 1 each way, and clears the sheet. */
    readonly holdPenAt: (x: number, y: number) => void;
    /** Lets the pens swing from where they're held. */
    readonly releasePen: () => void;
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
    // How wide each swing is at first, where 1 is the whole of the paper
    let acrossReach = 1;
    let downReach = 1;
    let swayStart = 0;
    let swayReach = 0;
    let version = 0;
    // Where the visitor holds the first pen, where that was at the last update, and how fast it's moving, in units a millisecond
    let heldX = 0;
    let heldY = 0;
    let lastX = 0;
    let lastY = 0;
    let speedX = 0;
    let speedY = 0;
    const pens = new Float32Array(PEN_COUNT * 2);
    let phase: 'held' | 'drawing' | 'resting' | 'clearing' = 'drawing';
    let swungMs = startMs;
    let restMs = 0;
    let ink = 1;
    chooseSwings();
    placePens();

    const model: TwoPensModel = {
        paths,
        get version() {
            return version;
        },
        get drawnLines() {
            return findDrawnLines();
        },
        pens,
        get arePensOut() {
            return phase === 'held' || phase === 'drawing';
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

        holdPenAt(x, y) {
            heldX = Math.max(-1, Math.min(1, x));
            heldY = Math.max(-1, Math.min(1, y));
            if (phase !== 'held') {
                phase = 'held';
                lastX = heldX;
                lastY = heldY;
                speedX = 0;
                speedY = 0;
            }
            placePens();
        },

        releasePen() {
            if (phase !== 'held') return;
            phase = 'drawing';
            ink = 1;
            swungMs = 0;
            swingFromHand();
            placePens();
        },

        update(deltaMs) {
            advance(deltaMs);
            placePens();
        },
    };
    return model;

    function advance(deltaMs: number): void {
        switch (phase) {
            case 'held': {
                if (deltaMs === 0) return;
                ink = Math.max(0, ink - deltaMs / QUICK_CLEAR_MS);
                // A speed measured over a few frames, so that one uneven frame as the visitor releases it doesn't decide the drawing
                const share = 1 - Math.exp(-deltaMs / SPEED_MS);
                speedX += ((heldX - lastX) / deltaMs - speedX) * share;
                speedY += ((heldY - lastY) / deltaMs - speedY) * share;
                lastX = heldX;
                lastY = heldY;
                return;
            }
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
    }

    function chooseSwings(): void {
        acrossReach = 1;
        downReach = 1;
        acrossStart = random.between(0, 2 * Math.PI);
        downStart = acrossStart + random.between(0.25, 1.3);
        swayStart = random.between(0, 2 * Math.PI);
        swayReach = random.between(0.1, 0.3);
        detune = random.between(0.004, 0.025) * (random.next() < 0.5 ? -1 : 1);
        tracePaths();
    }

    /**
     * Chooses the swings that carry the first pen on from where it's held, at
     * the speed that it's moving. A pendulum that's released without a push
     * is at the end of its swing, and one that's pushed is part way along it.
     */
    function swingFromHand(): void {
        const acrossTurn = findRounds() * 2 * Math.PI * rhythm[0] / DRAW_MS;
        const downTurn = findRounds() * 2 * Math.PI * (rhythm[1] + detune) / DRAW_MS;
        const pushX = speedX / acrossTurn;
        const pushY = speedY / downTurn;
        acrossReach = Math.min(1, Math.hypot(heldX, pushX));
        downReach = Math.min(1, Math.hypot(heldY, pushY));
        // Released in the middle, it wouldn't swing at all
        if (Math.max(acrossReach, downReach) < LEAST_REACH) {
            chooseSwings();
            return;
        }
        acrossStart = Math.atan2(heldX, pushX);
        downStart = Math.atan2(heldY, pushY);
        swayReach = 0;
        tracePaths();
    }

    function placePens(): void {
        const at = findDrawnLines() * 2;
        for (let pen = 0; pen < PEN_COUNT; pen++) {
            // The second pen hangs a little closer in, where it will start from if they're released without a push
            const share = findPenReach(pen) * Math.cos(pen * PEN_LAG);
            pens[pen * 2] = phase === 'held' ? heldX * share : paths[pen][at];
            pens[pen * 2 + 1] = phase === 'held' ? heldY * share : paths[pen][at + 1];
        }
    }

    function findDrawnLines(): number {
        return Math.min(LINES_PER_PEN, Math.floor((swungMs / DRAW_MS) * LINES_PER_PEN));
    }

    /** Pens that swing fewer times in each round of the pattern go round it more often, so every drawing has about as many lines. */
    function findRounds(): number {
        return ROUNDS / Math.sqrt(rhythm[0] * rhythm[1]);
    }

    function tracePaths(): void {
        version++;
        const [across, down] = rhythm;
        const rounds = findRounds();
        for (let pen = 0; pen < PEN_COUNT; pen++) {
            const path = paths[pen];
            const lag = pen * PEN_LAG;
            const reach = findPenReach(pen);
            for (let i = 0; i <= LINES_PER_PEN; i++) {
                const part = i / LINES_PER_PEN;
                const turn = part * rounds * 2 * Math.PI;
                const left = reach * Math.exp(-FADE * part);
                const sway = swayReach * Math.sin(turn * (across + detune * 2) + swayStart + lag);
                path[i * 2] = left * acrossReach * ((1 - swayReach) * Math.sin(turn * across + acrossStart + lag) + sway);
                path[i * 2 + 1] = left * downReach * Math.sin(turn * (down + detune) + downStart - lag);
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
/** How long the sheet takes to clear once the visitor holds the pen. */
const QUICK_CLEAR_MS = 350;
/** How far back the visitor's speed is measured. */
const SPEED_MS = 40;
/** The least that a swing the visitor starts can reach. */
const LEAST_REACH = 0.05;
/** How many times the pens go round the simplest pattern. */
const ROUNDS = 86;
/** How much the swings die away by the end. */
const FADE = 1.9;
/** How far the second pen is behind the first, in radians. */
const PEN_LAG = 0.42;

/** Returns how far a pen can swing. The second is a little shorter, so the two don't cover each other. */
function findPenReach(pen: number): number {
    return 1 - pen * 0.14;
}
