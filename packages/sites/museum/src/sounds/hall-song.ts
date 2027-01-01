import { createAudio90Song } from 'audio90';
import { GLASS, ROOM_AIR, SOFT_PAD } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The atrium and the entrance: a bright hall, where wide chords swell and fade, and glass rings now and then. */
export const HALL_SONG = createAudio90Song({
    bpm: 30,
    rowsPerBeat: 1,
    volume: 1.35,
    instruments: { A: ROOM_AIR, P: SOFT_PAD, G: GLASS },
    reverb: { size: 0.95, decayMs: 5500, damping: 0.4, level: 0.6 },
    echo: { timeMs: 700, feedback: 0.4, toneHz: 2400, isPingPong: true, level: 0.3 },
    mixer: [{}, { pan: -0.2 }, { pan: 0.2 }, { pan: 0.35 }],
    patterns: {
        start: `
            # air   | chord | chord | glass
            | C-4 A |       |       |
        `,
        morning: `
            # air | chord     | chord     | glass
            |     | D-3 P c7E | ===       |
            |     |           |           |
            |     |           |           | A-5 G v6
            |     |           |           |
            |     | ===       | A-2 P c7E |
            |     |           |           | E-6 v4
            |     |           |           |
            |     |           |           | B-5 v5
            |     | D-3 c7E   | ===       |
            |     |           |           |
            |     |           |           |
            |     |           |           | D-6 v5
            |     | ===       | G-2 c7E   |
            |     |           |           |
            |     |           |           | A-5 v4
            |     |           |           |
        `,
        noon: `
            # air | chord     | chord     | glass
            |     | D-3 P c7E | ===       |
            |     |           |           | E-6 v5
            |     |           |           |
            |     |           |           |
            |     | ===       | G-2 P c7E |
            |     |           |           |
            |     |           |           | D-6 v4
            |     |           |           | A-5 v5
            |     | D-3 c7E   | ===       |
            |     |           |           |
            |     |           |           | A-5 v3
            |     |           |           |
            |     | ===       | A-2 c7E   |
            |     |           |           | B-5 v5
            |     |           |           |
            |     |           |           | E-5 v5
        `,
    },
    order: ['start', 'morning', 'noon'],
    loop: 1,
});
