import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CIRCLES: Artwork = {
    id: 'circles',
    title: 'Drawing with Circles',
    description: 'Each circle here rides on the rim of the one before it and turns at a steady speed of its own. In the early nineteenth century Joseph Fourier showed how to choose a set of such motions to match almost any curve, and his method is now used to compress music and photographs. With only a few circles the drawing is rough. Draw a shape on the paper and the circles will trace it.',
    width: 540,
    height: 540,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-circles')).startCircles,
};
