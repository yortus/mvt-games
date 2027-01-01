import { createAudio90Song } from 'audio90';
import { BREEZE, CHIRPING_BIRD, TRILLING_BIRD, WHISTLING_BIRD } from './instruments';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/** The corridors with windows: the garden outside, with wind in the trees, and birds. */
export const GARDEN_SONG = createAudio90Song({
    bpm: 60,
    rowsPerBeat: 1,
    volume: 3.32,
    instruments: { B: BREEZE, c: CHIRPING_BIRD, w: WHISTLING_BIRD, t: TRILLING_BIRD },
    reverb: { size: 0.6, decayMs: 1600, damping: 0.6, level: 0.4 },
    mixer: [{}, { pan: -0.6 }, { pan: 0.55 }],
    patterns: {
        start: `
            # wind  | left | right
            | C-4 B |      |
        `,
        near: `
            # wind | left     | right
            |      |          |
            |      | w vC     |
            |      |          |
            |      |          |
            |      |          | c vA
            |      |          | c v7
            |      |          |
            |      | w vD     |
            |      |          |
            |      |          |
            |      |          |
            |      |          | t v9
            |      |          |
            |      |          |
            |      | c v5     |
            |      |          |
            |      |          |
            |      |          | c vB
            |      |          |
            |      | w v9     |
            |      |          |
            |      |          |
            |      |          |
            |      |          |
        `,
        far: `
            # wind | left     | right
            |      | t v5     |
            |      |          |
            |      |          |
            |      | t v6     |
            |      |          |
            |      |          | G-6 w v4
            |      |          |
            |      |          |
            |      |          |
            |      | A-6 c v5 |
            |      |          | G-6 w v5
            |      |          |
            |      |          |
            |      |          |
            |      |          |
            |      |          | c v8
            |      |          |
            |      | w vA     |
            |      |          |
            |      |          |
            |      |          | t v4
            |      |          |
            |      |          |
            |      |          |
            |      |          |
        `,
    },
    order: ['start', 'near', 'far'],
    loop: 1,
});
