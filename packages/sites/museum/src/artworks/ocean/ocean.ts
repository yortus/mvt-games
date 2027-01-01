import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const OCEAN: Artwork = {
    id: 'ocean',
    title: 'Twenty-Four Waves',
    description: 'Oceanographers describe a rough sea as a large number of simple waves, all crossing the same water at once. This one has twenty-four. Film studios have used the same approach to draw water since the 1990s. If you turn up the wind, small ripples appear almost immediately, while the long swell takes some time to build. The sun can be dragged across the sky, or below the horizon.',
    width: 720,
    height: 405,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-ocean')).startOcean,
};
