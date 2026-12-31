import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A tooth landing on the anchor: a short, dry click of brass on steel, in a wooden case. */
export const TICK = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 1, decayMs: 55, sustain: 0, releaseMs: 30 } },
        { ratio: 3.5, level: 0.5, envelope: { attackMs: 0, decayMs: 14, sustain: 0, releaseMs: 10 } },
    ],
    filter: { mode: 'lowpass12', cutoffHz: 2200 },
    lengthMs: 90,
    volume: 3.4,
    reverb: 0.2,
});

/** The two notes, one for each arm of the anchor. */
export const TICK_NOTES = ['A-5', 'E-5'] as const;
