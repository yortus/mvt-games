import { type Audio90Sound, createAudio90Sound } from 'audio90';
import type { FloorLook } from '../data';

// A footstep is a heel and then a toe. Each one is a knock, which is a low
// note that falls fast, with a scuff of noise over it. The floor changes how
// high the knock is, how bright the scuff is, and how much of the room
// answers. A step in a table doesn't start the envelope again, so the tables
// shape the heel and the toe with volumes of their own.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The note that a step on each kind of floor knocks at, as a MIDI note number. It's played at this note, or very near it. */
export const FOOTSTEP_NOTES: Readonly<Record<FloorLook, number>> = { stone: 55, oak: 47, slate: 52, pool: 62, pane: 58 };

/** The sound of a step on each kind of floor. */
export const FOOTSTEP_SOUNDS: Readonly<Record<FloorLook, Audio90Sound>> = {
    // Hard, in a hall that answers
    stone: createAudio90Sound({
        oscillator: { wave: 'triangle' },
        noise: 0.45,
        filter: { mode: 'lowpass12', cutoffHz: 1600 },
        envelope: { attackMs: 3, decayMs: 0, sustain: 1, releaseMs: 25 },
        stepMs: 11,
        steps: `
            # pitch  vol  bright
              +5     vF   fF
              +1     v9   fC
              -3     v4   f9
              -5     v1   f7
              -5     v0   f7
              -5     v0   f7
              +2     v6   fE
              -2     v3   fA
              -5     v1   f7
              -5     v0   f7
        `,
        lengthMs: 110,
        maxVoices: 2,
        volume: 0.7,
        reverb: 0.45,
    }),
    // Low and hollow, as a wooden floor is with a space beneath it
    oak: createAudio90Sound({
        oscillator: { wave: 'sine' },
        noise: 0.3,
        filter: { mode: 'lowpass12', cutoffHz: 900 },
        envelope: { attackMs: 3, decayMs: 0, sustain: 1, releaseMs: 40 },
        stepMs: 14,
        steps: `
            # pitch  vol  bright
              +7     vF   fF
              +3     vD   fC
              +0     v8   f9
              -1     v4   f7
              -2     v2   f6
              +4     v7   fC
              +1     v5   f9
              -1     v2   f7
              -2     v0   f6
        `,
        lengthMs: 126,
        maxVoices: 2,
        volume: 0.42,
        reverb: 0.15,
    }),
    // Dull and close, since a dark room's floor and walls soak it up
    slate: createAudio90Sound({
        oscillator: { wave: 'sine' },
        noise: 0.7,
        filter: { mode: 'lowpass12', cutoffHz: 750 },
        envelope: { attackMs: 2, decayMs: 0, sustain: 1, releaseMs: 35 },
        stepMs: 13,
        steps: `
            # pitch  vol  bright
              +4     vE   fF
              +1     vB   fC
              -2     v5   f9
              -4     v2   f7
              -4     v0   f7
              +1     v7   fD
              -2     v4   f9
              -4     v1   f7
              -4     v0   f7
        `,
        lengthMs: 117,
        maxVoices: 2,
        volume: 0.54,
        reverb: 0.12,
    }),
    // A polished floor like still water: a soft step, with a small, clear ring to it
    pool: createAudio90Sound({
        oscillator: { wave: 'sine' },
        noise: 0.18,
        filter: { mode: 'lowpass12', cutoffHz: 1500 },
        envelope: { attackMs: 2, decayMs: 0, sustain: 1, releaseMs: 90 },
        stepMs: 15,
        steps: `
            # pitch  vol  bright
              -12    vF   fF
              -13    v9   fB
              +12    v4   f9
              +12    v3   f8
              +12    v2   f8
              +12    v2   f7
              +12    v1   f7
              +12    v1   f6
        `,
        lengthMs: 120,
        maxVoices: 3,
        volume: 0.38,
        reverb: 0.7,
    }),
    // Thick glass on steel beams: a firm knock, with a little of the beams' hum under it
    pane: createAudio90Sound({
        oscillator: { wave: 'triangle' },
        noise: 0.22,
        filter: { mode: 'lowpass12', cutoffHz: 1300 },
        envelope: { attackMs: 3, decayMs: 0, sustain: 1, releaseMs: 70 },
        stepMs: 13,
        steps: `
            # pitch  vol  bright
              +4     vF   fF
              +0     vA   fC
              -12    v7   f9
              -12    v5   f8
              -12    v4   f7
              +1     v7   fD
              -12    v5   f9
              -12    v3   f8
              -12    v2   f7
        `,
        lengthMs: 117,
        maxVoices: 2,
        volume: 0.4,
        reverb: 0.5,
    }),
};
