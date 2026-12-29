import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CITY: Artwork = {
    id: 'city',
    title: 'City at Night',
    description: 'The buildings are worked out as they come into view. A tower\'s height, and the hour at which each of its windows goes dark, are calculated from its position in the street grid, so it will be the same if you pass it again. Drag to look around. The clock runs from six in the evening to six in the morning, and cutting the power gives a better view of the stars.',
    width: 720,
    height: 405,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-city')).startCity,
};
