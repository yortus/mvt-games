import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BURNING_SHIP: Artwork = {
    id: 'burning-ship',
    title: 'The Burning Ship',
    description: 'Michael Michelitsch and Otto Rössler published this fractal in 1992. The formula is the one used for the Mandelbrot set, also in this gallery, with a single change: any minus signs are dropped before each squaring. The result reminded them of a ship on fire, with masts and rigging. A line of smaller ships trails away to the left of the largest one.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-burning-ship')).startBurningShip,
};
