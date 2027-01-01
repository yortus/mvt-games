import { createAudio90Song } from 'audio90';
import { DRONES, DROP } from './instruments';
import { writeAt, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** How many rows the tap drips for before the song goes round. */
const ROW_COUNT = 240;
/** The notes that the drops land on, from the smallest drop to the biggest. */
const DRIP_NOTES: readonly string[] = ['D-6', 'A-5', 'F-5', 'E-5', 'D-5', 'A-4'];

/**
 * The Chaos gallery: a tap that drips over three drones that drift in and out of tune.
 * The gap before each drip comes from the one before by a simple rule, as a
 * real tap's does. No two bars are alike.
 */
export const CHAOS_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 4,
    volume: 1.58,
    instruments: { X: DRONES[0], Y: DRONES[1], Z: DRONES[2], d: DROP },
    reverb: { size: 0.9, decayMs: 4000, damping: 0.5, level: 0.5 },
    echo: { timeMs: 610, feedback: 0.45, toneHz: 1800, isPingPong: true, level: 0.35 },
    mixer: [{}, { pan: -0.3 }, { pan: 0.3 }, { pan: 0.1 }],
    patterns: {
        start: `
            # drone | drone | drone | tap
            | D-2 X | A-2 Y | D-3 Z v9 |
        `,
        dripping: writePattern(ROW_COUNT, [() => '', () => '', () => '', writeDrips(ROW_COUNT)]),
    },
    order: ['start', 'dripping'],
    loop: 1,
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Writes the dripping tap, over `rowCount` rows. Each gap comes from the last
 * by the logistic map, which is chaotic at this strength. The longer the
 * wait, the bigger the drop, and the lower its note.
 */
function writeDrips(rowCount: number): (row: number) => string {
    const cells: Record<number, string> = {};
    let x = 0.37;
    let row = 5;
    while (row < rowCount) {
        x = 3.86 * x * (1 - x);
        const size = Math.floor(x * DRIP_NOTES.length);
        cells[row] = `${DRIP_NOTES[size]} d v${4 + size}`;
        row += 3 + Math.round(x * 13);
    }
    return writeAt(cells);
}
