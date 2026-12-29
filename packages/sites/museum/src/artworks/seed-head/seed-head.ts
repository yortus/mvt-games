import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SEED_HEAD: Artwork = {
    id: 'seed-head',
    title: 'Seed Head',
    description: 'New seeds form in the middle of a sunflower and push the older ones outwards. Each is turned about 137.5 degrees from the one before, the angle that packs them most evenly. The spirals this creates usually number 21, 34 or 55, which all belong to the Fibonacci sequence. Move the angle by even a tenth of a degree and the packing begins to break up into spokes.',
    width: 560,
    height: 560,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-seed-head')).startSeedHead,
};
