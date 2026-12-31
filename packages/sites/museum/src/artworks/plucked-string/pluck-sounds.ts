import { type Audio90Sound, createAudio90Sound } from 'audio90';

// A plucked string sounds its harmonics together, and where it's plucked sets
// how loud each one is. One with a still point at the pluck isn't heard at
// all. So a string plucked in the middle is hollow, and one plucked near its
// end is thin and bright.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** How many places along half of the string have a sound of their own. The other half sounds the same. */
const PLACE_COUNT = 12;
/** An FM voice has four operators, so two voices make up a note's eight harmonics. */
const VOICE_HARMONICS = [[1, 2, 3, 4], [5, 6, 7, 8]];

/** The two sounds that make up a pluck at each place, from the end of the string to its middle. They're played together. */
const PLUCK_SOUNDS: readonly (readonly Audio90Sound[])[] = Array.from({ length: PLACE_COUNT }, (_, i) => {
    const place = (i + 0.5) / PLACE_COUNT / 2;
    const loudness = Math.hypot(...VOICE_HARMONICS.flat().map((harmonic) => findStrength(harmonic, place)));
    return VOICE_HARMONICS.map((harmonics) => createAudio90Sound({
        engine: 'fm',
        // Every operator is heard, and none pushes another, so each one is a harmonic
        operators: harmonics.map((harmonic) => ({
            ratio: harmonic,
            level: Math.max(0.0001, findStrength(harmonic, place)),
            envelope: { attackMs: 5, decayMs: 3400 / (1 + 0.45 * (harmonic - 1)), sustain: 0, releaseMs: 500 },
        })),
        lengthMs: 3400,
        maxVoices: 2,
        // A real string is far quieter plucked near its end. This one is only a little quieter
        volume: 1.75 * loudness ** -0.8,
        reverb: 0.25,
    }));
});

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the sounds that make up a pluck, `place` being how far along the string it is, from 0 to 1. */
export function findPluckSounds(place: number): readonly Audio90Sound[] {
    const fromEnd = Math.min(place, 1 - place);
    return PLUCK_SOUNDS[Math.min(PLACE_COUNT - 1, Math.floor(fromEnd * 2 * PLACE_COUNT))];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns how loud a harmonic is, from 0 to 1, for a string plucked at a place. */
function findStrength(harmonic: number, place: number): number {
    return Math.abs(Math.sin(harmonic * Math.PI * place)) / harmonic;
}
