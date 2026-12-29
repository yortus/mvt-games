import { createAudio90Song } from 'audio90';
import { BREEZE, CHIRPING_BIRD, DROP, STREAM, TRILLING_BIRD, WHISTLING_BIRD } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The Nature gallery: a stream, with birds nearer than they are in the corridor. */
export const NATURE_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 1,
    volume: 2.38,
    instruments: { S: STREAM, B: BREEZE, d: DROP, c: CHIRPING_BIRD, w: WHISTLING_BIRD, t: TRILLING_BIRD },
    reverb: { size: 0.5, decayMs: 1300, damping: 0.6, level: 0.35 },
    echo: { timeMs: 300, feedback: 0.1, toneHz: 2000, level: 0.1 },
    mixer: [{ pan: -0.3 }, { pan: 0.4 }, { pan: -0.4 }, { pan: 0.5 }, { pan: -0.55 }],
    patterns: {
        start: `
            # stream | wind     | drops | bird | bird
            | C-4 S  | C-4 B v7 |       |      |
        `,
        bank: `
            # stream | wind | drops    | bird     | bird
            |        |      |          |          |
            |        |      | E-5 d v5 |          |
            |        |      |          | t vD     |
            |        |      |          |          |
            |        |      | G-5 v4   |          | w vA
            |        |      |          |          |
            |        |      |          |          | w vC
            |        |      | C-5 v6   |          |
            |        |      | D-5 v4   | c vD     |
            |        |      |          | c vF     |
            |        |      |          |          |
            |        |      |          |          |
            |        |      | A-5 v3   |          |
            |        |      |          |          | t v7
            |        |      | E-5 v5   |          |
            |        |      |          | D-7 w vB |
            |        |      |          |          |
            |        |      |          |          |
            |        |      | C-5 v5   |          | c v8
            |        |      |          |          |
            |        |      |          | t vA     |
            |        |      | G-5 v5   |          |
            |        |      | D-5 v6   |          |
            |        |      |          |          | w vB
            |        |      |          |          |
            |        |      |          |          |
            |        |      | A-4 v5   | c v9     |
            |        |      |          |          |
            |        |      |          |          |
            |        |      | E-5 v4   |          |
        `,
    },
    order: ['start', 'bank', 'bank'],
    loop: 1,
});
