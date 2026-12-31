import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A wooden bar struck with a soft mallet. Its first overtone is two octaves up, as a marimba's is tuned to be, and dies away quickly. */
export const STRUCK_BAR = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 5, decayMs: 900, sustain: 0, releaseMs: 250 } },
        { ratio: 4, level: 0.22, velocity: 0.8, envelope: { attackMs: 5, decayMs: 130, sustain: 0, releaseMs: 60 } },
    ],
    rateScaling: 0.5,
    filter: { mode: 'lowpass12', cutoffHz: 1900 },
    lengthMs: 900,
    maxVoices: 7,
    volume: 1.4,
    reverb: 0.35,
});
