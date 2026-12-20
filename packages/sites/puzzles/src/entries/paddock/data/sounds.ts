import { createAudio90Sound } from 'audio90';

// The game's sound effects, for the Audio90. All were written for this game.
// They are woody and outdoors, to suit a paddock: a mallet knocks each rail
// of fence home, a pencil scratches a cross on a plan, and a whistled tune
// plays when the fence is finished. They are short and soft, since a puzzle
// is played in quiet. Each rail in a stroke is played a step higher than the
// last, chosen by the audio view, so a long stroke climbs as the fence grows.

/**
 * A rail knocked home: a short, hollow knock of wood. It's a triangle wave
 * that drops fast in pitch, through a band filter, with a tick of noise at
 * the start for the mallet's strike. The filter follows the note the audio
 * view chooses, so the knock rises with each rail.
 */
export const FENCED = createAudio90Sound({
    oscillator: { wave: 'triangle' },
    noise: 0.35,
    filter: { mode: 'bandpass', cutoffHz: 900, resonance: 0.35, keyTrack: 0.7 },
    envelope: { attackMs: 0, decayMs: 70, sustain: 0, releaseMs: 25 },
    note: 'G-4',
    glideTo: 'D-4',
    lengthMs: 75,
    priority: 1,
    volume: 1.6,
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
 * The paddock fenced: a cheerful whistled call that rises through a major
 * chord, dips, and ends on a held high note. The whistle is a sine with a
 * breath of noise, and vibrato on the held note. A step doesn't restart the
 * envelope, so the step table shapes each note with its own volume, and
 * each fades a little before the next, as a whistler breathes.
 */
export const SOLVED = createAudio90Sound({
    oscillator: { wave: 'sine' },
    noise: 0.06,
    filter: { mode: 'lowpass12', cutoffHz: 5000 },
    envelope: { attackMs: 20, decayMs: 0, sustain: 1, releaseMs: 280 },
    vibrato: { semitones: 0.25, hz: 6, delayMs: 700 },
    note: 'C-6',
    stepMs: 60,
    steps: `
        # pitch  vol
          +0     vE
          +0     v9
          +4     vE
          +4     v9
          +7     vF
          +7     vA
          +4     vE
          +4     v9
          +12    vF
          +12    vF
          +12    vE
          +12    vD
    `,
    lengthMs: 1300,
    priority: 2,
    volume: 0.5,
    reverb: 0.3,
});
