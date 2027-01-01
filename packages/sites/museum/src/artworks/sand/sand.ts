import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SAND: Artwork = {
    id: 'sand',
    title: 'Falling Sand',
    description: 'A grain drops if the space below it is empty and slides sideways if there is room. The heaps that result all have much the same slope, which engineers call the angle of repose. Dampening the sand makes them steeper. When the sand has run through, the frame turns over by itself, or you can turn it sooner. Touch the glass to pour in more.',
    width: 540,
    height: 600,
    costMs: 0.5,
    hasUsablePicture: true,
    load: async () => (await import('./start-sand')).startSand,
};
