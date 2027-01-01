import { type Audio90Sound, createAudio90Sound } from 'audio90';
import { STEP_COUNT } from './models';

// Each stair's note is eight notes at once, an octave apart. The ones in the
// middle are loud, and the lowest and the highest can hardly be heard. So
// after twelve steps up, the notes are just where they started, and it's hard
// to hear one leave at the top as another comes in at the bottom.

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A part of a stair's note. */
export interface StairSound {
    readonly sound: Audio90Sound;
    readonly note: number;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The lowest note of the first stair, and how many octaves sound together. */
export const LOWEST_NOTE = 24;
export const OCTAVE_COUNT = 8;
/** An FM voice has four operators, so two voices make up a stair's eight notes. */
const VOICE_OCTAVES = 4;
/** The top of the bell curve, halfway between the lowest octave and the highest, and how wide the curve is, in semitones. */
const LOUDEST_NOTE = LOWEST_NOTE + 6 * (OCTAVE_COUNT - 1);
const CURVE_WIDTH = 20;

/** The two sounds of each stair, each with the MIDI note number to play it at: the lower four octaves, and the upper four. They're played together. */
export const STAIR_SOUNDS: readonly (readonly StairSound[])[] = Array.from({ length: STEP_COUNT }, (_, step) => [0, VOICE_OCTAVES].map((lowest) => {
    const note = LOWEST_NOTE + step + 12 * lowest;
    const sound = createAudio90Sound({
        engine: 'fm',
        // Every operator is heard, and none pushes another, so each one is an octave
        operators: Array.from({ length: VOICE_OCTAVES }, (_each, i) => ({
            ratio: 2 ** i,
            level: findOctaveLevel(note + 12 * i),
            envelope: { attackMs: 14, decayMs: 1500, sustain: 0, releaseMs: 260 },
        })),
        lengthMs: 620,
        maxVoices: 3,
        volume: 1.2,
        reverb: 0.3,
    });
    return { sound, note };
}));

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns how loud a stair's part is, from 0 to 1, by its own note, as a MIDI note number. It's a bell curve, with its top just above middle C. */
export function findOctaveLevel(note: number): number {
    return Math.exp(-(((note - LOUDEST_NOTE) / CURVE_WIDTH) ** 2));
}
