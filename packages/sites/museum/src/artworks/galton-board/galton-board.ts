import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const GALTON_BOARD: Artwork = {
    id: 'galton-board',
    title: 'Galton Board',
    description: 'At every pin a ball can fall to the left or to the right, so there is no telling which bin it will end in. A few hundred of them always make much the same shape, high in the middle and low at the sides. The curve behind the bins shows what to expect. Francis Galton had a board like this made in the 1870s, filled with lead shot, and used it in his lectures. The funnel can be moved along its rail.',
    width: 760,
    height: 950,
    costMs: 0.6,
    hasUsablePicture: true,
    load: async () => (await import('./start-galton-board')).startGaltonBoard,
};
