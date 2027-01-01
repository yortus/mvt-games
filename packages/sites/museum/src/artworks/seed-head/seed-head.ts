import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SEED_HEAD: Artwork = {
    id: 'seed-head',
    title: 'Seed Head',
    description: 'Each new seed in this picture is turned about 137.5 degrees from the one before, the angle that packs them most evenly, and pushes the older seeds outwards. A real sunflower arrives at much the same pattern, although it fills its head from the rim towards the middle. The spirals often number 21, 34 or 55, all numbers from the Fibonacci sequence. Move the angle by even a tenth of a degree and the packing begins to break up into spokes.',
    width: 560,
    height: 560,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-seed-head')).startSeedHead,
};
