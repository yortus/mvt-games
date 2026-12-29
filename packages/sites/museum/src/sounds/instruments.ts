import { createAudio90Sound } from 'audio90';

// What the rooms' songs play. Each one is soft, and slow to start and to
// stop, so a visitor hears a room rather than a tune. All were made for this
// museum.

// ---------------------------------------------------------------------------
// Air
// ---------------------------------------------------------------------------

/** The air in a big room: a low, soft rush that hardly changes. */
export const ROOM_AIR = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'lowpass12', cutoffHz: 260 },
    lfo: { rateHz: 0.07, cutoff: 0.4, isRetriggered: false },
    envelope: { attackMs: 2000, decayMs: 0, sustain: 1, releaseMs: 1500 },
    volume: 1.2,
});

/** Wind in the trees outside. It rises and falls, a gust about every twelve seconds. */
export const BREEZE = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'lowpass12', cutoffHz: 420 },
    lfo: { rateHz: 0.083, cutoff: 0.8, volume: 0.45, isRetriggered: false },
    envelope: { attackMs: 2500, decayMs: 0, sustain: 1, releaseMs: 1500 },
    volume: 0.95,
});

// ---------------------------------------------------------------------------
// Tones
// ---------------------------------------------------------------------------

/** A wide, warm chord that swells in and fades out over seconds. */
export const SOFT_PAD = createAudio90Sound({
    oscillator: { wave: 'triangle', unison: 3, detune: 0.12, spread: 0.7 },
    filter: { mode: 'lowpass12', cutoffHz: 900 },
    envelope: { attackMs: 3000, decayMs: 0, sustain: 1, releaseMs: 4500 },
    volume: 0.2,
    reverb: 0.6,
});

/** Bowed strings, a little brighter than the pad, that swell in more quickly. */
export const STRINGS = createAudio90Sound({
    oscillator: { wave: 'saw', unison: 5, detune: 0.18, spread: 0.8 },
    filter: { mode: 'lowpass12', cutoffHz: 1100, keyTrack: 0.3 },
    envelope: { attackMs: 1800, decayMs: 0, sustain: 1, releaseMs: 3500 },
    volume: 0.13,
    chorus: 0.3,
    reverb: 0.5,
});

/** A glass struck softly, that rings for a few seconds. Its modulator is a whole number of times the note, so it rings in tune. */
export const GLASS = createAudio90Sound({
    engine: 'fm',
    algorithm: '2>1',
    operators: [
        { envelope: { attackMs: 4, decayMs: 2600, sustain: 0, releaseMs: 1200 } },
        { ratio: 4, level: 0.35, velocity: 0.8, envelope: { attackMs: 0, decayMs: 500, sustain: 0, releaseMs: 300 } },
    ],
    volume: 0.55,
    reverb: 0.6,
    echo: 0.15,
});

/** A piano in the next room: a soft hammer, and a body that mellows as it rings. */
export const FAR_PIANO = createAudio90Sound({
    engine: 'fm',
    algorithm: '2>1',
    operators: [
        { envelope: { attackMs: 3, decayMs: 2800, sustain: 0, releaseMs: 700 } },
        { level: 0.5, velocity: 0.8, envelope: { attackMs: 0, decayMs: 700, sustain: 0.05, releaseMs: 300 } },
    ],
    rateScaling: 0.4,
    volume: 0.8,
    reverb: 0.5,
});

// ---------------------------------------------------------------------------
// Birds
// ---------------------------------------------------------------------------

/** What the birds share: a pure whistle, off among the trees. */
const BIRD = {
    oscillator: { wave: 'sine' },
    envelope: { attackMs: 6, decayMs: 0, sustain: 1, releaseMs: 60 },
    volume: 0.3,
    reverb: 0.3,
} as const;

/** A small bird: four quick chirps, each one falling. */
export const CHIRPING_BIRD = createAudio90Sound({
    ...BIRD,
    note: 'C-7',
    stepMs: 26,
    steps: `
        # pitch  vol
          +7     vA
          +4     vF
          +1     v6
          +0     v0
          +7     vA
          +4     vF
          +1     v6
          +0     v0
          +8     v9
          +5     vD
          +1     v5
          +0     v0
          +7     v6
          +4     v9
          +1     v3
          +0     v0
    `,
    lengthMs: 420,
});

/** A bird with a slower song: a high note, and a lower one held after it. */
export const WHISTLING_BIRD = createAudio90Sound({
    ...BIRD,
    note: 'A-6',
    stepMs: 60,
    steps: `
        # pitch  vol
          +5     v7
          +5     vD
          +5     v9
          +5     v0
          +1     v8
          +0     vC
          +0     vD
          +0     v9
          +0     v4
          +0     v0
    `,
    lengthMs: 600,
});

/** A bird that trills between two notes, louder and then softer. */
export const TRILLING_BIRD = createAudio90Sound({
    ...BIRD,
    note: 'E-7',
    stepMs: 34,
    steps: `
        # pitch  vol
          +0     v3
          +3     v5
          +0     v6
          +3     v8
          +0     vA
          +3     vC
          +0     vC
          +3     vC
          +0     vA
          +3     v8
          +0     v6
          +3     v4
          +0     v2
          +0     v0
    `,
    lengthMs: 476,
});

// ---------------------------------------------------------------------------
// Water
// ---------------------------------------------------------------------------

/** A stream running over stones, always changing. */
export const STREAM = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 850, resonance: 0.45 },
    lfo: { shape: 'random', rateHz: 11, cutoff: 0.35, volume: 0.3, isRetriggered: false },
    envelope: { attackMs: 2500, decayMs: 0, sustain: 1, releaseMs: 1500 },
    volume: 0.55,
});

/** A drop falling into still water: a short note that jumps up as it ends. */
export const DROP = createAudio90Sound({
    oscillator: { wave: 'sine' },
    modEnvelope: { to: 'pitch', amount: -9, envelope: { attackMs: 0, decayMs: 70, sustain: 0, releaseMs: 0 } },
    envelope: { attackMs: 2, decayMs: 130, sustain: 0, releaseMs: 60 },
    volume: 1.9,
    reverb: 0.55,
    echo: 0.25,
});

// ---------------------------------------------------------------------------
// Drones and machines
// ---------------------------------------------------------------------------

/** What the Chaos gallery's three drones share. Each one wanders a little off its note, at a rate of its own. */
const DRONE = {
    oscillator: { wave: 'triangle' },
    filter: { mode: 'lowpass12', cutoffHz: 700 },
    envelope: { attackMs: 3000, decayMs: 0, sustain: 1, releaseMs: 1500 },
    volume: 0.16,
    reverb: 0.4,
} as const;

/** Three drones. No two of their rates fit together, so the beating between them doesn't repeat. */
export const DRONES = [
    createAudio90Sound({ ...DRONE, lfo: { rateHz: 0.053, pitch: 0.16, pan: 0.5, isRetriggered: false } }),
    createAudio90Sound({ ...DRONE, lfo: { rateHz: 0.071, pitch: 0.2, pan: 0.5, isRetriggered: false } }),
    createAudio90Sound({ ...DRONE, lfo: { rateHz: 0.087, pitch: 0.13, pan: 0.5, isRetriggered: false } }),
] as const;

/** A lamp that's on: a soft, hollow note, held until it goes off. */
export const LAMP_TONE = createAudio90Sound({
    oscillator: { wave: 'pulse', pulseWidth: 0.5 },
    filter: { mode: 'lowpass12', cutoffHz: 800, keyTrack: 0.4 },
    envelope: { attackMs: 60, decayMs: 900, sustain: 0.35, releaseMs: 500 },
    volume: 0.45,
    reverb: 0.4,
});

/** A switch, deep inside a machine. */
export const SWITCH_CLICK = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 1900, resonance: 0.3 },
    envelope: { attackMs: 0, decayMs: 14, sustain: 0, releaseMs: 10 },
    volume: 0.6,
    reverb: 0.35,
});

/** A film running past a projector's lamp, 24 pictures a second. */
export const PROJECTOR = createAudio90Sound({
    oscillator: { unison: 0 },
    noise: 1,
    filter: { mode: 'bandpass', cutoffHz: 1100, resonance: 0.35 },
    lfo: { shape: 'saw', rateHz: 24, volume: 0.6, isRetriggered: false },
    envelope: { attackMs: 2000, decayMs: 0, sustain: 1, releaseMs: 1000 },
    volume: 0.45,
});

/** The projector's motor. */
export const MOTOR = createAudio90Sound({
    oscillator: { wave: 'triangle', unison: 2, detune: 0.06 },
    filter: { mode: 'lowpass12', cutoffHz: 300 },
    lfo: { rateHz: 0.4, pitch: 0.04, isRetriggered: false },
    envelope: { attackMs: 2000, decayMs: 0, sustain: 1, releaseMs: 1000 },
    volume: 0.16,
});

// ---------------------------------------------------------------------------
// Night
// ---------------------------------------------------------------------------

/** A cricket: three quick, high chirps. */
export const CRICKET = createAudio90Sound({
    oscillator: { wave: 'sine' },
    note: 'C-8',
    envelope: { attackMs: 3, decayMs: 0, sustain: 1, releaseMs: 20 },
    stepMs: 20,
    steps: `
        # vol
          v9
          v0
          vC
          v0
          vF
          v5
          v0
    `,
    lengthMs: 140,
    volume: 0.2,
    reverb: 0.25,
});

/** An owl, a long way off: one hoot, then a longer one that wavers. */
export const OWL = createAudio90Sound({
    oscillator: { wave: 'sine' },
    note: 'G-4',
    envelope: { attackMs: 40, decayMs: 0, sustain: 1, releaseMs: 200 },
    stepMs: 90,
    steps: `
        # pitch  vol
          -1     v8
          +0     vC
          +0     v6
          +0     v0
          +0     v0
          +0     v0
          +0     v0
          -1     v9
          +0     vD
          +0     vA
          +0     vD
          +0     v9
          -1     v4
          -1     v0
    `,
    lengthMs: 1260,
    volume: 0.075,
    reverb: 0.8,
});
