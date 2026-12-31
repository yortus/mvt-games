import { createAudio90Sound } from 'audio90';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** A pin dropping into a notch: a small, dry click. */
export const PIN_CLICK = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 1, decayMs: 26, sustain: 0, releaseMs: 15 } },
        { ratio: 3.5, level: 0.4, envelope: { attackMs: 0, decayMs: 10, sustain: 0, releaseMs: 5 } },
    ],
    note: 'C-6',
    filter: { mode: 'lowpass12', cutoffHz: 2400 },
    lengthMs: 50,
    volume: 1.6,
    reverb: 0.12,
});

/** The barrel stopping against a pin: a dull knock. */
export const BARREL_KNOCK = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 1, decayMs: 80, sustain: 0, releaseMs: 40 } },
        { ratio: 1.5, level: 0.45, envelope: { attackMs: 0, decayMs: 30, sustain: 0, releaseMs: 10 } },
    ],
    note: 'G-3',
    filter: { mode: 'lowpass12', cutoffHz: 1100 },
    lengthMs: 140,
    volume: 4.2,
    reverb: 0.15,
});

/** The bolt sliding back: a lower, longer clunk. */
export const BOLT_CLUNK = createAudio90Sound({
    engine: 'fm',
    operators: [
        { envelope: { attackMs: 1, decayMs: 190, sustain: 0, releaseMs: 80 } },
        { ratio: 2.5, level: 0.55, envelope: { attackMs: 0, decayMs: 50, sustain: 0, releaseMs: 20 } },
    ],
    note: 'C-3',
    filter: { mode: 'lowpass12', cutoffHz: 1500 },
    lengthMs: 280,
    volume: 5.6,
    reverb: 0.25,
});
