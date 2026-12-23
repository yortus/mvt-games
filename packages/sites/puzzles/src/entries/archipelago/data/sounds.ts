import { createAudio90Sound } from 'audio90';

// The game's sound effects, for the Audio90. All were written for this game.
// They are soft and calm, to suit a tropical sea on holiday: each bridge
// built is a soft, hollow knock, like a block of wood set down, a link
// cleared is a small splash, and wind chimes ring when every island is
// joined. They are
// short and quiet, since a puzzle is played in quiet. Each bridge built in a
// stroke is played a step higher than the last, chosen by the audio view, so
// a long stroke climbs a peaceful scale.

/**
 * A bridge built: a soft, hollow knock, like a block of wood set down. It's
 * a sine with a click of noise in a quick attack and a short fall, warmed by
 * a little room, at the note the audio view chooses.
 */
export const BUILT = createAudio90Sound({
    oscillator: { wave: 'sine' },
    noise: 0.12,
    filter: { mode: 'lowpass12', cutoffHz: 2600, keyTrack: 0.5 },
    envelope: { attackMs: 1, decayMs: 140, sustain: 0, releaseMs: 60 },
    note: 'C-5',
    glideTo: 'B-4',
    lengthMs: 150,
    priority: 1,
    volume: 1.2,
    reverb: 0.2,
});

/**
 * A bridge made double: two knocks, quick, the second a fourth higher. A
 * step doesn't restart the volume envelope, so the step table shapes each
 * knock with its own volumes.
 */
export const DOUBLED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    noise: 0.12,
    filter: { mode: 'lowpass12', cutoffHz: 2600, keyTrack: 0.5 },
    envelope: { attackMs: 1, decayMs: 0, sustain: 1, releaseMs: 60 },
    note: 'C-5',
    stepMs: 24,
    steps: `
        # pitch  vol
          +0     vF
          +0     v7
          +0     v2
          +5     vF
          +5     v9
          +5     v4
          +5     v1
    `,
    lengthMs: 190,
    priority: 1,
    volume: 1.1,
    reverb: 0.2,
});

/** A link cleared: a small, soft splash, as if its road dropped in the water, noise through a band that falls away. */
export const CLEARED = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 1500, resonance: 0.2 },
    envelope: { attackMs: 6, decayMs: 0, sustain: 1, releaseMs: 40 },
    stepMs: 30,
    steps: `
        # vol
          vC
          vF
          vA
          v6
          v4
          v2
          v1
    `,
    lengthMs: 220,
    priority: 1,
    volume: 1.6,
});

/**
 * A change that breaks a rule: a dull double thud, like a door knocked
 * twice, the second lower. A step doesn't restart the volume envelope, so
 * the step table shapes each thud with its own volumes.
 */
export const CLASHED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    filter: { mode: 'lowpass12', cutoffHz: 420 },
    envelope: { attackMs: 0, decayMs: 0, sustain: 1, releaseMs: 20 },
    note: 'A-3',
    stepMs: 18,
    steps: `
        # pitch  vol
          +0     vF
          +0     v8
          +0     v3
          +0     v0
          -4     vF
          -4     v8
          -4     v3
          -4     v0
    `,
    lengthMs: 150,
    priority: 2,
    volume: 1.4,
});

/** A stroke taken back: a short blip that slides down, as if run backwards. */
export const UNDONE = createAudio90Sound({
    oscillator: { wave: 'sine' },
    envelope: { attackMs: 15, decayMs: 50, sustain: 0, releaseMs: 20 },
    note: 'E-5',
    glideTo: 'A-4',
    lengthMs: 60,
    priority: 1,
    volume: 0.9,
});

/**
 * Every island joined: wind chimes stirred by a breeze, high and clear,
 * rising and falling and rising again. Each chime rings and fades, then the
 * next strikes. A step doesn't restart the envelope, so the step table
 * shapes each chime with its own volumes.
 */
export const SOLVED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    filter: { mode: 'lowpass12', cutoffHz: 7000 },
    envelope: { attackMs: 4, decayMs: 0, sustain: 1, releaseMs: 500 },
    note: 'C-6',
    stepMs: 70,
    steps: `
        # pitch  vol
          +0     vF
          +0     v8
          +7     vF
          +7     v8
          +4     vE
          +4     v7
          +12    vF
          +12    v8
          +9     vD
          +9     v7
          +16    vF
          +16    vC
          +16    v9
          +16    v6
    `,
    lengthMs: 1400,
    priority: 2,
    volume: 0.4,
    reverb: 0.45,
});
