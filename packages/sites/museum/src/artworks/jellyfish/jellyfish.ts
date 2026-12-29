import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const JELLYFISH: Artwork = {
    id: 'jellyfish',
    title: 'Jellyfish',
    description: 'Jellyfish were swimming in the oceans more than 500 million years ago, long before the first fish with jaws. They have neither a brain nor a heart. To move, the animal squeezes its bell and lets it spring back, and the recoil gives a second push that costs it almost no energy. Touch the water to attract them with a light.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-jellyfish')).startJellyfish,
};
