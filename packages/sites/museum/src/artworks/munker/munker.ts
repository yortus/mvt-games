import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MUNKER: Artwork = {
    id: 'munker',
    title: 'Munker Illusion',
    description: 'All six balls are the same beige. They look pink, green or violet because of the thin stripes that pass in front of them, and each one appears to change as it drifts from one third of the picture to the next. Hans Munker described the effect in Munich in 1970. The eye blends a colour with the fine lines across it, although the reason is still debated. Drag a ball to move it, or take away the stripes in front.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-munker')).startMunker,
};
