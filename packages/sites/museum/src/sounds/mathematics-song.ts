import { createAudio90Song } from 'audio90';
import { GLASS, ROOM_AIR } from './instruments';
import { writeEvery, writePattern } from './write-pattern';

// ---------------------------------------------------------------------------
// Song
// ---------------------------------------------------------------------------

/**
 * The Mathematics gallery: three glasses that strike every third, fourth and
 * fifth beat. They only strike together once in sixty.
 */
export const MATHEMATICS_SONG = createAudio90Song({
    bpm: 100,
    rowsPerBeat: 1,
    volume: 2.14,
    instruments: { A: ROOM_AIR, G: GLASS },
    reverb: { size: 0.85, decayMs: 4200, damping: 0.4, level: 0.5 },
    echo: { timeBeats: 1.5, feedback: 0.35, toneHz: 2600, isPingPong: true, level: 0.3 },
    mixer: [{}, { pan: -0.45 }, { pan: 0 }, { pan: 0.45 }],
    patterns: {
        start: `
            # air   | thirds | fourths | fifths
            | C-4 A |        |         |
        `,
        // Each glass goes round notes of its own, and every one of them is in one scale, so any two sound well together
        counting: writePattern(60, [
            () => '',
            writeEvery(3, ['A-5', 'E-5', 'G-5', 'D-5', 'C-6'], 'G v4'),
            writeEvery(4, ['C-5', 'G-4', 'E-5'], 'G v6'),
            writeEvery(5, ['C-4', 'A-3', 'E-4', 'G-3'], 'G v8'),
        ]),
    },
    order: ['start', 'counting'],
    loop: 1,
});
