import { createAudio90Song } from 'audio90';
import { ROOM_AIR, SOFT_BASS, SOFT_SQUARE } from './instruments';
import { writeAt, writeEvery, type WriteCell, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

/** The four chords, each as the notes that a machine with too few voices would play one after another. */
const CHORDS = [
    ['D-4', 'A-4', 'D-5', 'F-5'],
    ['A#3', 'F-4', 'A#4', 'D-5'],
    ['F-4', 'C-5', 'F-5', 'A-5'],
    ['C-4', 'G-4', 'C-5', 'E-5'],
] as const;
const ROWS_PER_CHORD = 32;

/** Goes up and down each chord's notes on every other row, a little louder on the lowest. */
const playChords: WriteCell = (row) => {
    if (row % 2 === 1) return '';
    const chord = CHORDS[Math.floor(row / ROWS_PER_CHORD)];
    const step = (row / 2) % 6;
    const note = chord[step < 4 ? step : 6 - step];
    return `${note} S ${step === 0 ? 'v7' : 'v5'}`;
};

/** A slow tune over them, with long rests. */
const TUNE: Readonly<Record<number, string>> = {
    8: 'A-5 S v4', 20: 'G-5 S v4', 26: 'F-5 S v3', 40: 'F-5 S v4', 52: 'D-5 S v3', 72: 'C-6 S v4', 84: 'A-5 S v4', 90: 'G-5 S v3', 104: 'G-5 S v4', 116: 'E-5 S v3',
};

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/**
 * The Pixels gallery and its corridor: chords played one note at a time, as
 * a small computer with three voices had to, but softly, as if in another
 * room.
 */
export const PIXELS_SONG = createAudio90Song({
    bpm: 66,
    rowsPerBeat: 4,
    volume: 3.2,
    instruments: { A: ROOM_AIR, S: SOFT_SQUARE, B: SOFT_BASS },
    reverb: { size: 0.7, decayMs: 2600, damping: 0.6, level: 0.4 },
    echo: { timeBeats: 0.75, feedback: 0.4, toneHz: 1600, isPingPong: true, level: 0.35 },
    mixer: [{}, { pan: -0.2 }, { pan: 0.25 }, { pan: 0 }],
    patterns: {
        start: `
            # air   | chords | tune | bass
            | C-4 A |        |      |
        `,
        round: writePattern(CHORDS.length * ROWS_PER_CHORD, [
            () => '',
            playChords,
            writeAt(TUNE),
            writeEvery(ROWS_PER_CHORD, ['D-2', 'A#1', 'F-2', 'C-2'], 'B v8'),
        ]),
        // The chords alone, so the tune isn't there every time round
        rest: writePattern(CHORDS.length * ROWS_PER_CHORD, [() => '', playChords, () => '', writeEvery(ROWS_PER_CHORD, ['D-2', 'A#1', 'F-2', 'C-2'], 'B v8')]),
    },
    order: ['start', 'rest', 'round'],
    loop: 1,
});
