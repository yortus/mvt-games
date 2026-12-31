import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One of the notes that the plate can sound: how many still lines cross it each way, near enough, and the note itself, as a MIDI note number. */
export interface PlateNote {
    readonly across: number;
    readonly along: number;
    readonly note: number;
}

/**
 * A square metal plate with sand on it, which a bow makes ring. The plate
 * shakes everywhere but along some lines, and the sand is thrown about until
 * it comes to rest on them. Each note has lines of its own.
 *
 * A finger on the plate keeps it still there, so one of the lines has to run
 * under the finger. The plate is bowed again for as long as a finger is on
 * it. If it's left alone, it's bowed every so often, on the next note.
 *
 * Places on the plate go from 0 to 1, across it and down it.
 */
export interface PlateModel {
    /** Which of `PLATE_NOTES` it sounds. A new one bows it. */
    noteIndex: number;
    /** Where each grain is: x and y, one after another. */
    readonly grains: Float32Array;
    /** How much of each of the note's two shapes the plate moves in: they add up to how it moves. */
    readonly mix: readonly [number, number];
    /** How hard it shakes, from 0 to 1. */
    readonly shaking: number;
    /** How many strokes of the bow there have been. */
    readonly strokeCount: number;
    /** Where the finger is, while there is one. */
    readonly finger: { readonly x: number; readonly y: number } | undefined;
    /** Puts a finger on the plate, or moves it, and bows it if it's new there. */
    readonly touch: (x: number, y: number) => void;
    readonly letGo: () => void;
    /** Spreads the sand evenly again. */
    readonly scatter: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PlateModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the plate, with its sand spread evenly, as it's bowed for the first time. */
export function createPlateModel({ random }: PlateModelOptions): PlateModel {
    const grains = new Float32Array(2 * GRAIN_COUNT);
    const mix: [number, number] = [1, 1];
    let noteIndex = random.nextIndex(PLATE_NOTES.length);
    let finger: { x: number; y: number } | undefined;
    let shaking = 0;
    let strokeCount = 0;
    let strokeMsLeft = 0;
    /** How long it's been since the last stroke ended, with nobody touching it. */
    let restMs = 0;
    scatter();
    bowFreely();

    return {
        get noteIndex() {
            return noteIndex;
        },
        set noteIndex(value) {
            noteIndex = value;
            bowFreely();
        },
        grains,
        mix,
        get shaking() {
            return shaking;
        },
        get strokeCount() {
            return strokeCount;
        },
        get finger() {
            return finger;
        },
        touch(x, y) {
            const isNew = finger === undefined;
            finger = { x: clampToPlate(x), y: clampToPlate(y) };
            runLineUnderFinger(finger.x, finger.y);
            if (isNew) bow();
        },
        letGo() {
            finger = undefined;
        },
        scatter,
        update(deltaMs) {
            if (deltaMs === 0) return;
            strokeMsLeft = Math.max(0, strokeMsLeft - deltaMs);
            if (strokeMsLeft === 0) {
                restMs += deltaMs;
                if (finger !== undefined) bow();
                else if (restMs >= REST_MS) {
                    noteIndex = (noteIndex + 1) % PLATE_NOTES.length;
                    bowFreely();
                }
            }
            const isBowed = strokeMsLeft > 0;
            shaking += ((isBowed ? 1 : 0) - shaking) * (1 - Math.exp(-deltaMs / (isBowed ? SWELL_MS : FADE_MS)));
            if (shaking > STILL) moveGrains(deltaMs / 1000);
        },
    };

    function bow(): void {
        strokeCount++;
        strokeMsLeft = STROKE_MS;
        restMs = 0;
    }

    /** Bows it with no finger on it, so the two shapes mix evenly, one way or the other. */
    function bowFreely(): void {
        mix[0] = 1;
        mix[1] = random.next() < 0.5 ? -1 : 1;
        if (finger !== undefined) runLineUnderFinger(finger.x, finger.y);
        bow();
    }

    function scatter(): void {
        for (let i = 0; i < grains.length; i++) grains[i] = random.next();
    }

    /**
     * Mixes the note's two shapes so that they cancel out at a place. A square
     * plate can move in either of them, or in any mix of the two, at the same
     * pitch.
     */
    function runLineUnderFinger(x: number, y: number): void {
        const { across, along } = PLATE_NOTES[noteIndex];
        const first = wave(across, x) * wave(along, y);
        const second = wave(along, x) * wave(across, y);
        const size = Math.hypot(first, second);
        // Both have a line here already, so any mix does
        if (size < 1e-4) return;
        mix[0] = (Math.SQRT2 * second) / size;
        mix[1] = (-Math.SQRT2 * first) / size;
    }

    function moveGrains(seconds: number): void {
        const { across, along } = PLATE_NOTES[noteIndex];
        const [first, second] = mix;
        // Sand slides toward the nearest line, and it's thrown about on the way, the further the harder the plate shakes there
        const slide = 1 - Math.exp(-SLIDES_PER_SECOND * shaking * seconds);
        const toss = TOSS * Math.sqrt(seconds) * shaking;
        for (let i = 0; i < grains.length; i += 2) {
            const x = grains[i];
            const y = grains[i + 1];
            const acrossX = wave(across, x);
            const acrossY = wave(across, y);
            const alongX = wave(along, x);
            const alongY = wave(along, y);
            const height = first * acrossX * alongY + second * alongX * acrossY;
            const slopeX = -Math.PI * (first * across * rise(across, x) * alongY + second * along * rise(along, x) * acrossY);
            const slopeY = -Math.PI * (first * along * acrossX * rise(along, y) + second * across * alongX * rise(across, y));
            const share = (slide * height) / (slopeX * slopeX + slopeY * slopeY + FLATTEST);
            const jump = toss * (Math.abs(height) + LEAST_TOSS);
            grains[i] = bounceInside(x - share * slopeX + (random.next() - 0.5) * jump);
            grains[i + 1] = bounceInside(y - share * slopeY + (random.next() - 0.5) * jump);
        }
    }
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const GRAIN_COUNT = 5200;
/** How long a stroke of the bow lasts. */
export const STROKE_MS = 2600;
/** How long the plate is left alone between strokes. */
const REST_MS = 7500;

/** The note that the plate's lowest shape sounds, as a MIDI note number, and how that shape's lines add up. */
const LOWEST_NOTE = 48;
const LOWEST_SUM = 5;

/** The notes, from the lowest. More lines need a higher note, in proportion to the sum of their squares. */
export const PLATE_NOTES: readonly PlateNote[] = ([[1, 2], [0, 3], [1, 3], [2, 3], [1, 4], [2, 4], [3, 4], [3, 5]] as const)
    .map(([across, along]) => ({ across, along, note: LOWEST_NOTE + 12 * Math.log2((across ** 2 + along ** 2) / LOWEST_SUM) }));

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SWELL_MS = 220;
const FADE_MS = 420;
/** The grains don't move for less shaking than this. */
const STILL = 0.02;
const SLIDES_PER_SECOND = 1.7;
const TOSS = 0.32;
/** Even a line is never quite still, so a line of sand has some width. */
const LEAST_TOSS = 0.05;
/** Keeps a grain from being flung off a place that's nearly level, such as the middle of a square. */
const FLATTEST = 3;

// Half a cycle of a cosine, and of a sine, read thousands of times a frame
const TABLE_SIZE = 1024;
const COSINES = Float32Array.from({ length: 2 * TABLE_SIZE }, (_, i) => Math.cos((i * Math.PI) / TABLE_SIZE));
const SINES = Float32Array.from({ length: 2 * TABLE_SIZE }, (_, i) => Math.sin((i * Math.PI) / TABLE_SIZE));

function wave(lines: number, at: number): number {
    return COSINES[Math.round(lines * at * TABLE_SIZE) % (2 * TABLE_SIZE)];
}

function rise(lines: number, at: number): number {
    return SINES[Math.round(lines * at * TABLE_SIZE) % (2 * TABLE_SIZE)];
}

function clampToPlate(at: number): number {
    return Math.min(1, Math.max(0, at));
}

function bounceInside(at: number): number {
    if (at < 0) return Math.min(1, -at);
    return at > 1 ? Math.max(0, 2 - at) : at;
}
