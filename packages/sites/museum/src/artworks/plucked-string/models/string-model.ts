import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A string stretched between two ends, shown in slow motion. The visitor
 * pulls it aside anywhere along its length, and lets go. It then moves in all
 * its harmonics at once: as a whole, in halves, in thirds and so on. The
 * higher ones die away first.
 *
 * A finger can rest lightly on it, at a half, a third or a quarter of the way
 * along. Then only the harmonics that are still at that place go on.
 *
 * Places along it go from 0 to 1. How far it's aside goes from -1 to 1, up
 * for less than 0.
 */
export interface StringModel {
    /** The note that it sounds with no finger on it, as a MIDI note number, which needn't be whole. */
    openNote: number;
    /** Which of `FINGER_PLACES` the finger is at. */
    fingerIndex: number;
    /** The note that it sounds with the finger where it is. */
    readonly note: number;
    /** How far aside each point along it is, evenly spaced. There are `POINT_COUNT` of them. */
    readonly shape: Float32Array;
    /** How strongly each harmonic sounds now, from 0 to about 1, from the lowest. */
    readonly strengths: Float32Array;
    /** Where the visitor has pulled it aside to, while they hold it. */
    readonly held: { readonly place: number; readonly aside: number } | undefined;
    /** How many times it's been plucked, and where along it, and how far aside it was, for the last one. */
    readonly pluckCount: number;
    readonly pluckPlace: number;
    readonly pluckAside: number;
    /** Takes hold of it at a place, or moves the hand that holds it, which pulls it aside. */
    readonly pull: (place: number, aside: number) => void;
    /** Lets it go. */
    readonly pluck: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface StringModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the string, just plucked. */
export function createStringModel({ random }: StringModelOptions): StringModel {
    const shape = new Float32Array(POINT_COUNT);
    const strengths = new Float32Array(HARMONIC_COUNT);
    /** How far each harmonic moves it, just after the last pluck. */
    const swings = new Float32Array(HARMONIC_COUNT);
    let openNote = 45;
    let fingerIndex = 0;
    let held: { place: number; aside: number } | undefined;
    let pluckCount = 0;
    let pluckPlace = 0.5;
    let pluckAside = 0;
    let sincePluck = 0;
    let restMs = 0;
    pluckByItself();
    updateShape();

    return {
        get openNote() {
            return openNote;
        },
        set openNote(value) {
            openNote = value;
        },
        get fingerIndex() {
            return fingerIndex;
        },
        set fingerIndex(value) {
            fingerIndex = value;
        },
        get note() {
            return openNote + 12 * Math.log2(FINGER_PLACES[fingerIndex]);
        },
        shape,
        strengths,
        get held() {
            return held;
        },
        get pluckCount() {
            return pluckCount;
        },
        get pluckPlace() {
            return pluckPlace;
        },
        get pluckAside() {
            return pluckAside;
        },
        pull(place, aside) {
            held = { place: Math.min(1 - NEAREST_END, Math.max(NEAREST_END, place)), aside: Math.min(1, Math.max(-1, aside)) };
            updateShape();
        },
        pluck() {
            if (held === undefined) return;
            const { place, aside } = held;
            held = undefined;
            restMs = -EXTRA_REST_MS;
            startSwing(place, aside);
            updateShape();
        },
        update(deltaMs) {
            if (held !== undefined || deltaMs === 0) return;
            sincePluck += deltaMs / 1000;
            restMs += deltaMs;
            if (restMs > REST_MS) pluckByItself();
            updateShape();
        },
    };

    function pluckByItself(): void {
        restMs = 0;
        startSwing(random.between(0.08, 0.5), random.next() < 0.5 ? -0.55 : 0.55);
    }

    /** Works out how much of each harmonic there is in a string that's pulled to a corner. */
    function startSwing(place: number, aside: number): void {
        pluckCount++;
        pluckPlace = place;
        pluckAside = aside;
        sincePluck = 0;
        for (let i = 0; i < HARMONIC_COUNT; i++) {
            const harmonic = i + 1;
            swings[i] = (2 * aside * Math.sin(harmonic * Math.PI * place)) / (harmonic ** 2 * Math.PI ** 2 * place * (1 - place));
        }
    }

    function updateShape(): void {
        if (held !== undefined) {
            const { place, aside } = held;
            for (let i = 0; i < POINT_COUNT; i++) {
                const at = i / (POINT_COUNT - 1);
                shape[i] = aside * (at < place ? at / place : (1 - at) / (1 - place));
            }
            strengths.fill(0);
            return;
        }
        shape.fill(0);
        const fingerAt = FINGER_PLACES[fingerIndex];
        for (let i = 0; i < HARMONIC_COUNT; i++) {
            const harmonic = i + 1;
            const isStopped = harmonic % fingerAt !== 0;
            const left = swings[i] * Math.exp(-sincePluck * (SLOWEST_FADE + EXTRA_FADE * harmonic + (isStopped ? STOPPED_FADE : 0)));
            // What reaches the ear is the pull on the string's end, which is stronger for a higher harmonic
            strengths[i] = Math.abs(left) * harmonic;
            if (Math.abs(left) < 0.0005) continue;
            const now = left * Math.cos(2 * Math.PI * SWINGS_PER_SECOND * harmonic * sincePluck);
            for (let point = 1; point < POINT_COUNT - 1; point++) shape[point] += now * SINES[(harmonic * point) % SINES.length];
        }
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const POINT_COUNT = 129;
export const HARMONIC_COUNT = 24;
/** Where the finger can be, as the number of equal parts that it divides the string into. With 1, it isn't on the string. */
export const FINGER_PLACES: readonly number[] = [1, 2, 3, 4];
/** The range of notes that it can be tuned to. */
export const LOWEST_NOTE = 38;
export const HIGHEST_NOTE = 57;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How close to an end the visitor can hold it. */
const NEAREST_END = 0.03;
/** How slowly it's shown: how many times a second its lowest harmonic goes there and back. */
const SWINGS_PER_SECOND = 0.75;
/** How quickly the harmonics die away, a second. */
const SLOWEST_FADE = 0.22;
const EXTRA_FADE = 0.09;
const STOPPED_FADE = 6;
/** How long it's left before it's plucked by itself, and how much longer after the visitor plucks it. */
const REST_MS = 6500;
const EXTRA_REST_MS = 9000;
/** A whole wave, at twice as many places as there are gaps between the points. */
const SINES = Float32Array.from({ length: 2 * (POINT_COUNT - 1) }, (_, i) => Math.sin((i * Math.PI) / (POINT_COUNT - 1)));
