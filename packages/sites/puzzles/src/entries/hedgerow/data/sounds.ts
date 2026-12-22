import { createAudio90Sound } from 'audio90';

// The game's sound effects, for the Audio90. All were written for this game.
// They are soft and calm, to suit a meadow in early summer: each side of
// hedge planted is a gentle pluck, like a thumb piano, a pencil scratches a
// cross on a plan, and a songbird sings when the hedge is finished. They are
// short and quiet, since a puzzle is played in quiet. Each side planted in a
// stroke is played a step higher than the last, chosen by the audio view, so
// a long stroke climbs a peaceful scale as the hedge grows.

/**
 * A side of hedge planted: a soft, round pluck, like a thumb piano. It's a
 * sine with a touch of triangle in a quick attack and a gentle fall, warmed
 * by a little room, at the note the audio view chooses.
 */
export const PLANTED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    filter: { mode: 'lowpass12', cutoffHz: 2400, keyTrack: 0.5 },
    envelope: { attackMs: 3, decayMs: 260, sustain: 0, releaseMs: 120 },
    note: 'G-4',
    lengthMs: 280,
    priority: 1,
    volume: 1.1,
    reverb: 0.25,
});

/** A side crossed out: two quick scratches of a pencil, noise through a high band filter. */
export const CROSSED = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 4200, resonance: 0.25 },
    envelope: { attackMs: 0, decayMs: 0, sustain: 1, releaseMs: 10 },
    stepMs: 14,
    steps: `
        # vol
          vC
          v5
          v0
          vF
          v6
          v0
    `,
    lengthMs: 90,
    priority: 1,
    volume: 1.3,
});

/** A mark rubbed out: a brief, soft brush of noise, like an eraser on paper. */
export const RUBBED = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 2400 },
    envelope: { attackMs: 12, decayMs: 70, sustain: 0, releaseMs: 30 },
    lengthMs: 70,
    priority: 1,
    volume: 2.2,
});

/**
 * A mark that breaks a rule: a dull double thud, like a post knocked
 * crooked, the second lower. A step doesn't restart the volume envelope,
 * so the step table shapes each thud with its own volumes.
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
 * The hedge finished: a songbird's short phrase, high and bright, rising and
 * tumbling, then a held, trilled note. It's a sine with a breath of noise,
 * and a quick vibrato on the last note for the trill. A step doesn't restart
 * the envelope, so the step table shapes each chirp with its own volume.
 */
export const SOLVED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    noise: 0.04,
    filter: { mode: 'lowpass12', cutoffHz: 7000 },
    envelope: { attackMs: 10, decayMs: 0, sustain: 1, releaseMs: 300 },
    vibrato: { semitones: 0.6, hz: 14, delayMs: 650 },
    note: 'E-6',
    stepMs: 45,
    steps: `
        # pitch  vol
          +0     vD
          +0     v6
          +5     vE
          +5     v6
          +9     vF
          +7     vA
          +4     vE
          +4     v6
          +9     vD
          +12    vF
          +12    vE
          +12    vE
          +12    vD
          +12    vC
          +12    vB
    `,
    lengthMs: 1200,
    priority: 2,
    volume: 0.4,
    reverb: 0.35,
});
