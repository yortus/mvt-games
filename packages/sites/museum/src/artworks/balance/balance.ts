import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BALANCE: Artwork = {
    id: 'balance',
    title: 'Balanced Composition',
    description: 'Painters learn that a small dark shape near the edge of a canvas can balance a large pale one close to the middle. Each block in this composition has a weight, which depends on its size and the strength of its colour, and the lines shift until the two sides are equal. The beam at the bottom shows any difference. Touch a block to change its colour.',
    width: 560,
    height: 660,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-balance')).startBalance,
};
