import { type Audio90Sound, createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** What each of the two loops plays: the same soft piano, a little apart, so that a listener can follow either one. */
export const LOOP_SOUNDS: readonly Audio90Sound[] = [{ pan: -0.45, level: 0.3 }, { pan: 0.45, level: 0.2 }].map(({ pan, level }) => createAudio90Sound({
    engine: 'fm',
    algorithm: '2>1',
    operators: [
        { envelope: { attackMs: 6, decayMs: 1100, sustain: 0, releaseMs: 260 } },
        { level, velocity: 0.6, envelope: { attackMs: 0, decayMs: 420, sustain: 0.05, releaseMs: 200 } },
    ],
    rateScaling: 0.4,
    lengthMs: 800,
    maxVoices: 5,
    volume: 0.42,
    pan,
    reverb: 0.3,
}));
