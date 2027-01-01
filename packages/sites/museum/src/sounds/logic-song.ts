import { createAudio90Song } from 'audio90';
import { LAMP_TONE, MOTOR, SWITCH_CLICK } from './instruments';
import { writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** How high the counter counts: five lamps, which are all off again after 32. */
const COUNT = 32;

/**
 * The Logic gallery: a machine that counts in twos. It has five lamps, each
 * with a note. The highest is on for every other count, and each of the
 * others is half as fast as the one above it.
 */
export const LOGIC_SONG = createAudio90Song({
    bpm: 80,
    rowsPerBeat: 1,
    volume: 1.58,
    instruments: { M: MOTOR, L: LAMP_TONE, k: SWITCH_CLICK },
    reverb: { size: 0.75, decayMs: 2600, damping: 0.5, level: 0.4 },
    mixer: [{}, { pan: 0.4 }, { pan: 0.2 }, {}, { pan: -0.2 }, { pan: -0.4 }, { pan: 0.1 }],
    patterns: {
        start: `
            # hum      | ones | twos | fours | eights | sixteens | switch
            | E-2 M vC |      |      |       |        |          |
        `,
        counting: writePattern(COUNT, [
            () => '',
            writeLamp(1, 'B-4 L v5'),
            writeLamp(2, 'F#4 L v7'),
            writeLamp(4, 'E-4 L v6'),
            writeLamp(8, 'B-3 L vA'),
            writeLamp(16, 'E-3 L vC'),
            () => 'k',
        ]),
    },
    order: ['start', 'counting'],
    loop: 1,
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Writes a lamp of the counter, worth `value`: `cell` as it comes on, and a release as it goes off. */
function writeLamp(value: number, cell: string): (row: number) => string {
    const isOn = (count: number): boolean => Math.floor(count / value) % 2 === 1;
    return (row) => {
        if (isOn(row) === isOn((row + COUNT - 1) % COUNT)) return '';
        return isOn(row) ? cell : '===';
    };
}
