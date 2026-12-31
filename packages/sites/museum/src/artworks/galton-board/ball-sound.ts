import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A ball landing on the others in its bin: a tiny, soft tap. */
export const BALL_TAP = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 1, decayMs: 34, sustain: 0, releaseMs: 20 } },
        { ratio: 2.5, level: 0.3, envelope: { attackMs: 0, decayMs: 10, sustain: 0, releaseMs: 5 } },
    ],
    filter: { mode: 'lowpass12', cutoffHz: 1800 },
    lengthMs: 60,
    maxVoices: 4,
    volume: 2.8,
    reverb: 0.15,
});
