import { createAudio90Song } from 'audio90';
import { FAR_PIANO, ROOM_AIR, SOFT_BASS } from './instruments';
import { writeEvery, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** How many beats each of three wheels takes to go round. */
const TURNS = [5, 6, 8] as const;
/** They're all back where they started after this many beats, and not before. */
const ROW_COUNT = 120;

/**
 * The Machines gallery: three gear wheels of different sizes that turn
 * together. Each sounds a note every time it comes round, so the three notes
 * drift apart, and meet again after two minutes. It's quieter than most of
 * the rooms' songs, since the machines have sounds of their own.
 */
export const MACHINES_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 1,
    volume: 2,
    instruments: { A: ROOM_AIR, P: FAR_PIANO, B: SOFT_BASS },
    reverb: { size: 0.85, decayMs: 3200, damping: 0.5, level: 0.45 },
    mixer: [{}, { pan: 0.35 }, { pan: -0.35 }, {}],
    patterns: {
        start: `
            # air   | small wheel | middle wheel | big wheel
            | C-4 A |             |              |
        `,
        turning: writePattern(ROW_COUNT, [
            () => '',
            writeEvery(TURNS[0], ['A-4', 'E-4', 'A-4', 'F#4'], 'P v5'),
            writeEvery(TURNS[1], ['D-4', 'D-4', 'E-4', 'B-3'], 'P v6'),
            writeEvery(TURNS[2], ['D-3', 'G-2', 'A-2'], 'B v8'),
        ]),
    },
    order: ['start', 'turning'],
    loop: 1,
});
