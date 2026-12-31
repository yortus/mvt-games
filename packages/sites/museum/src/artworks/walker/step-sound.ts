import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A foot coming down on sand: a soft, low pat. */
export const SAND_STEP = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'lowpass12', cutoffHz: 1000 },
    envelope: { attackMs: 6, decayMs: 95, sustain: 0, releaseMs: 40 },
    lengthMs: 150,
    maxVoices: 3,
    volume: 8.5,
    reverb: 0.1,
});
