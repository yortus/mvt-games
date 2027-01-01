import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A knock on a wooden floor, as someone across a large room hears it. */
export const KNOCK = createAudio90Sound({
    engine: 'fm',
    note: 'G-3',
    operators: [
        { envelope: { attackMs: 3, decayMs: 260, sustain: 0, releaseMs: 80 } },
        { ratio: 2.5, level: 0.3, envelope: { attackMs: 3, decayMs: 70, sustain: 0, releaseMs: 40 } },
    ],
    filter: { mode: 'lowpass12', cutoffHz: 1500 },
    lengthMs: 300,
    maxVoices: 5,
    volume: 3.4,
    reverb: 0.4,
});
