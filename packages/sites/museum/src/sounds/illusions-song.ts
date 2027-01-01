import { createAudio90Song } from 'audio90';
import { GLASS, ROOM_AIR, SOFT_PAD } from './instruments';
import { writeAt, type WriteCell, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The scale that the glasses climb, five notes to an octave, with this many beats to a note. */
const SCALE = ['C', 'D', 'E', 'G', 'A'];
const BEATS_PER_NOTE = 3;
/** How many glasses climb together, an octave apart. */
const GLASS_COUNT = 5;
const MOST_VOLUME = 8;
const ROW_COUNT = 4 * SCALE.length * BEATS_PER_NOTE;

/**
 * The Illusions gallery, whose song fools the ear. Its notes seem to climb for
 * ever, and never arrive anywhere. Five glasses play each note together, an
 * octave apart. The lowest fades in as it climbs, and the highest fades out,
 * so after an octave each one is where the one above it was. Roger Shepard
 * made the first scale like this, in 1964.
 */
export const ILLUSIONS_SONG = createAudio90Song({
    bpm: 72,
    rowsPerBeat: 1,
    volume: 0.88,
    instruments: { A: ROOM_AIR, P: SOFT_PAD, G: GLASS },
    reverb: { size: 0.9, decayMs: 4800, damping: 0.45, level: 0.55 },
    echo: { timeBeats: 1.5, feedback: 0.3, toneHz: 2200, isPingPong: true, level: 0.2 },
    mixer: [{}, {}, { pan: -0.4 }, { pan: 0.2 }, { pan: 0 }, { pan: -0.2 }, { pan: 0.4 }],
    patterns: {
        start: `
            # air   | chord | glasses, from the lowest up
            | C-4 A |       |         |         |         |         |
        `,
        climbing: writePattern(ROW_COUNT, [
            () => '',
            writeAt({ 0: 'C-3 P c7E', 15: 'A-2 c7C', 30: 'F-2 c7E', 45: 'G-2 c5A' }),
            ...Array.from({ length: GLASS_COUNT }, (_, glass) => writeGlass(glass)),
        ]),
    },
    order: ['start', 'climbing'],
    loop: 1,
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Writes one glass of the five, counted from the lowest. It's loudest in the middle of all that they climb. */
function writeGlass(glass: number): WriteCell {
    return (row) => {
        if (row % BEATS_PER_NOTE !== 0) return '';
        const step = (row / BEATS_PER_NOTE) % SCALE.length;
        const height = (glass + step / SCALE.length) / GLASS_COUNT;
        const volume = Math.round(MOST_VOLUME * Math.sin(Math.PI * height) ** 2);
        return volume === 0 ? '' : `${SCALE[step]}-${glass + 2} G v${volume.toString(16).toUpperCase()}`;
    };
}
