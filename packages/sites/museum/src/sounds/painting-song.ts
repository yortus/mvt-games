import { createAudio90Song } from 'audio90';
import { FAR_PIANO, STRINGS } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The Painting gallery: slow strings, and a piano somewhere further off. */
export const PAINTING_SONG = createAudio90Song({
    bpm: 30,
    rowsPerBeat: 2,
    volume: 2.08,
    instruments: { S: STRINGS, p: FAR_PIANO },
    reverb: { size: 0.8, decayMs: 3400, damping: 0.5, level: 0.5 },
    chorus: { depth: 0.4, rateHz: 0.3, level: 0.4 },
    mixer: [{ pan: -0.2 }, { pan: 0.2 }, { pan: 0.3 }],
    patterns: {
        // Each chord keeps a note of the one before it
        first: `
            # strings   | strings   | piano
            | F-3 S c4B | ===       |
            |           |           |
            |           |           | C-5 p v6
            |           |           | A-4 v5
            |           |           |
            |           |           | E-5 v6
            |           |           |
            |           |           |
            | ===       | D-3 S c7A |
            |           |           | D-5 v6
            |           |           |
            |           |           | A-4 v5
            |           |           | F-4 v5
            |           |           |
            |           |           |
            |           |           |
            | A#2 c4B   | ===       |
            |           |           |
            |           |           | F-5 v6
            |           |           |
            |           |           | D-5 v5
            |           |           |
            |           |           | A-4 v4
            |           |           |
            | ===       | C-3 c7E   |
            |           |           |
            |           |           | G-4 v5
            |           |           | D-5 v6
            |           |           |
            |           |           | C-5 v5
            |           |           |
            |           |           |
        `,
        second: `
            # strings   | strings   | piano
            | F-3 S c7C | ===       | A-4 p v5
            |           |           |
            |           |           |
            |           |           | C-5 v5
            |           |           |
            |           |           | F-5 v6
            |           |           |
            |           |           |
            | ===       | A-2 S c7F |
            |           |           |
            |           |           | E-5 v6
            |           |           |
            |           |           | C-5 v5
            |           |           |
            |           |           | G-4 v4
            |           |           |
            | D-3 c7A   | ===       |
            |           |           | A-4 v5
            |           |           | D-5 v6
            |           |           |
            |           |           |
            |           |           | F-5 v5
            |           |           |
            |           |           |
            | ===       | C-3 c7E   |
            |           |           | E-5 v5
            |           |           |
            |           |           | D-5 v5
            |           |           |
            |           |           | G-4 v5
            |           |           |
            |           |           |
        `,
    },
    order: ['first', 'second'],
    loop: 0,
});
