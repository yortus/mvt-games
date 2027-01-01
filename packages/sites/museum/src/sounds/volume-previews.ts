import { createAudio80Sound } from 'audio90';

// What the menu's volume sliders play as they move, so a visitor hears what
// they're choosing. The museum's own chips stand still while the menu is
// open, so these play on the page's, which are Audio80s. Each is about as
// loud as what it stands for.

/** A room, as its slider moves: a soft, open chord. */
export const ROOMS_PREVIEW = createAudio80Sound({
    wavetable: '89AC DEEF FFEE DCA9 8653 2110 0011 2356',
    note: 'D-4',
    arpeggio: [0, 7, 14],
    stepMs: 45,
    envelope: { attackMs: 25, decayMs: 0, sustain: 1, releaseMs: 180 },
    lengthMs: 270,
    volume: 0.32,
});

/** A footstep, as its slider moves: a heel and then a toe. */
export const FOOTSTEPS_PREVIEW = createAudio80Sound({
    wave: 'noise',
    note: 'C-3',
    filter: 'a',
    envelope: { attackMs: 3, decayMs: 0, sustain: 1, releaseMs: 20 },
    stepMs: 14,
    steps: `
        # vol
          vF
          v7
          v2
          v0
          v0
          v7
          v3
          v1
    `,
    volume: 0.42,
});
