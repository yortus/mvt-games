import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Which of the two loops: the outer one, which keeps time, or the inner one, which runs a little faster. */
export type LoopIndex = 0 | 1;

/**
 * Two loops of the same tune, `NOTE_COUNT` notes long. They start together,
 * and one runs a little faster, so it slips ahead. The two copies blur, and
 * then lock into step a note apart, over and over, until they've gone all the
 * way round and meet again.
 *
 * The visitor can turn either loop by hand, as if it were a wheel.
 */
export interface LoopsModel {
    /** The tune that both play, as MIDI note numbers. */
    readonly tune: readonly number[];
    /** How far each loop has gone, in notes, from 0 up to `NOTE_COUNT`. Note 0 sounds at 0, and note 1 at 1. */
    readonly places: readonly [number, number];
    /** How many notes each has sounded, and which note was its last, by its place in the tune. */
    readonly noteCounts: readonly [number, number];
    readonly lastNotes: readonly [number, number];
    /** How much faster the inner loop runs, from 0 for no faster to 1. */
    drift: number;
    /** Takes hold of a loop, which stops it, or lets go of it with undefined. */
    heldLoop: LoopIndex | undefined;
    /** Turns the loop that's held, by a number of notes, forward for more than 0. Every note that goes by sounds. */
    readonly turnBy: (notes: number) => void;
    /** Hurries the inner loop on until the two are together. */
    readonly bringTogether: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LoopsModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the two loops, together, on a tune of their own. */
export function createLoopsModel({ random }: LoopsModelOptions): LoopsModel {
    const tune = writeTune(random);
    // Just before the first note, so that it sounds
    const places: [number, number] = [NOTE_COUNT - 0.5, NOTE_COUNT - 0.5];
    const noteCounts: [number, number] = [0, 0];
    const lastNotes: [number, number] = [0, 0];
    let drift = 0.35;
    let heldLoop: LoopIndex | undefined;
    let isComingTogether = false;

    return {
        tune,
        places,
        noteCounts,
        lastNotes,
        get drift() {
            return drift;
        },
        set drift(value) {
            drift = value;
        },
        get heldLoop() {
            return heldLoop;
        },
        set heldLoop(value) {
            heldLoop = value;
            isComingTogether = false;
        },
        turnBy(notes) {
            if (heldLoop !== undefined) move(heldLoop, notes);
        },
        bringTogether() {
            isComingTogether = true;
        },
        update(deltaMs) {
            const seconds = deltaMs / 1000;
            if (heldLoop !== 0) move(0, NOTES_PER_SECOND * seconds);
            if (heldLoop !== 1) move(1, (NOTES_PER_SECOND + drift * MOST_DRIFT) * seconds);
            if (isComingTogether) comeTogether(CATCH_UP * seconds);
        },
    };

    /** Moves a loop on, or back for less than 0, and sounds the last note that goes by. */
    function move(loop: LoopIndex, notes: number): void {
        const from = places[loop];
        const to = from + notes;
        if (Math.floor(from) !== Math.floor(to)) {
            noteCounts[loop]++;
            lastNotes[loop] = wrap(notes > 0 ? Math.floor(to) : Math.floor(to) + 1);
        }
        places[loop] = wrap(to);
    }

    function comeTogether(most: number): void {
        const apart = wrap(places[0] - places[1]);
        // The short way round
        const shortest = apart > NOTE_COUNT / 2 ? apart - NOTE_COUNT : apart;
        if (Math.abs(shortest) > most) {
            move(1, Math.sign(shortest) * most);
            return;
        }
        move(1, shortest);
        places[1] = places[0];
        isComingTogether = false;
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How many notes long the tune is. */
export const NOTE_COUNT = 12;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const NOTES_PER_SECOND = 4.6;
/** How many notes a second the inner loop can gain at most. */
const MOST_DRIFT = 0.36;
/** How many notes a second it gains, or loses, on its way back to the other. */
const CATCH_UP = 3;
/** Five notes to an octave, any two of which sound well together, from D in the middle of a piano up. */
const SCALE: readonly number[] = [57, 60, 62, 64, 67, 69, 72, 74];

/**
 * Writes a tune that skips about its scale, and never plays a note twice
 * running. The higher notes fall on one beat and the lower ones on the next,
 * so that two copies that are out of step make a new tune between them.
 */
function writeTune(random: Random): number[] {
    const tune: number[] = [];
    const half = SCALE.length / 2;
    for (let i = 0; i < NOTE_COUNT; i++) {
        // Three groups of four, with their high notes in different places
        const isHigh = [false, true, false, true, true, false, true, false, false, true, true, false][i];
        let next = 0;
        do next = SCALE[(isHigh ? half : 0) + random.nextIndex(half)];
        while (next === tune[i - 1] || (i === NOTE_COUNT - 1 && next === tune[0]));
        tune.push(next);
    }
    return tune;
}

function wrap(place: number): number {
    return ((place % NOTE_COUNT) + NOTE_COUNT) % NOTE_COUNT;
}
