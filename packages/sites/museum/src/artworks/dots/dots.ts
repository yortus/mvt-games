import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const DOTS: Artwork = {
    id: 'dots',
    title: 'Boats at Sunset',
    description: 'In the 1880s some painters began to work in small dots of unmixed colour, relying on the viewer\'s eye to blend them. Nine colours are used in this picture, applied one at a time across the whole canvas. Seen close to, the sea contains a good deal of orange. It turns back into evening light a few steps away. Touch the picture to scatter the dots.',
    width: 900,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-dots')).startDots,
};
