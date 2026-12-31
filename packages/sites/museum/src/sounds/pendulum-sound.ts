import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The bar under each pendulum, from the longest pendulum to the shortest, as MIDI note numbers: five notes to an octave, so that any of them sound well together. */
export const PENDULUM_NOTES: readonly number[] = [50, 53, 55, 57, 60, 62, 65, 67, 69, 72];

/** A thin metal bar, brushed by a ball with felt on it. It rings softly. */
export const BRUSHED_BAR = createAudio90Sound({
    engine: 'fm',
    algorithm: '2>1',
    operators: [
        { envelope: { attackMs: 12, decayMs: 1700, sustain: 0, releaseMs: 500 } },
        { ratio: 4, level: 0.13, envelope: { attackMs: 8, decayMs: 300, sustain: 0, releaseMs: 200 } },
    ],
    rateScaling: 0.4,
    filter: { mode: 'lowpass12', cutoffHz: 1500 },
    lengthMs: 1300,
    maxVoices: 9,
    volume: 0.32,
    reverb: 0.5,
});
