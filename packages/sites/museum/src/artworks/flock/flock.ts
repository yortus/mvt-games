import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FLOCK: Artwork = {
    id: 'flock',
    title: 'Murmuration',
    description: 'Starlings gather in the late afternoon, mostly in winter, and may fly together for half an hour before they settle to roost. Researchers who photographed them above Rome found that each bird keeps track of only six or seven others. The birds in this picture likewise respond to their neighbours, matching their speed and avoiding collisions. Touch the sky to bring in a hawk.',
    width: 640,
    height: 480,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-flock')).startFlock,
};
