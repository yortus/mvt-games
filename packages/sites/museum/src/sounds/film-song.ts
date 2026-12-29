import { createAudio90Song } from 'audio90';
import { MOTOR, PROJECTOR, SOFT_PAD } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The Film gallery and its corridor: a projector running, and a score that you can only half hear. */
export const FILM_SONG = createAudio90Song({
    bpm: 30,
    rowsPerBeat: 1,
    volume: 1.9,
    instruments: { R: PROJECTOR, M: MOTOR, P: SOFT_PAD },
    reverb: { size: 0.5, decayMs: 1500, damping: 0.7, level: 0.4 },
    mixer: [{ pan: 0.15 }, { pan: 0.15 }, { pan: -0.2 }, { pan: 0.2 }],
    patterns: {
        start: `
            # film  | motor | score | score
            | C-4 R | A-1 M |       |
        `,
        score: `
            # film | motor | score     | score
            |      |       | D-3 P c37 vA| ===
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       | ===       | A#2 P c47 vA
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       | G-2 c37 vA| ===
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       | ===       | D-3 c57 vA
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       |           |
            |      |       | ===       | ===
            |      |       |           |
            |      |       |           |
            |      |       |           |
        `,
    },
    order: ['start', 'score'],
    loop: 1,
});
