import { createAudio90Song } from 'audio90';
import { CRICKET, GLASS, OWL, ROOM_AIR, SOFT_PAD } from './instruments';
import { writeAt, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** How long the song is, in rows. */
const ROW_COUNT = 120;

/** The Night Room and its corridor: crickets, a low hum of night air, a few far bells for the stars, and an owl once a minute. */
export const NIGHT_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 2,
    volume: 2.06,
    instruments: { A: ROOM_AIR, P: SOFT_PAD, k: CRICKET, G: GLASS, o: OWL },
    reverb: { size: 1, decayMs: 6500, damping: 0.5, level: 0.6 },
    echo: { timeMs: 900, feedback: 0.5, toneHz: 2200, isPingPong: true, level: 0.35 },
    mixer: [{}, {}, { pan: -0.65 }, { pan: 0.6 }, { pan: 0.2 }, { pan: -0.4 }],
    patterns: {
        start: `
            # air   | hum       | cricket | cricket | stars | owl
            | C-4 A | A-2 P c7C v5 |         |         |       |
        `,
        night: writePattern(ROW_COUNT, [
            () => '',
            () => '',
            // One chirps for a while and then rests, and the other answers at a pace of its own
            (row) => (row % 40 < 26 && row % 2 === 0 ? 'k vD' : ''),
            (row) => ((row + 14) % 60 < 33 && row % 3 === 0 ? 'D-7 k v9' : ''),
            writeAt({ 9: 'E-5 G v4', 22: 'B-4 G v5', 41: 'A-5 G v3', 57: 'E-5 G v4', 66: 'A-4 G v5', 83: 'B-5 G v3', 99: 'E-5 G v5', 108: 'A-5 G v3' }),
            writeAt({ 75: 'o' }),
        ]),
    },
    order: ['start', 'night'],
    loop: 1,
});
