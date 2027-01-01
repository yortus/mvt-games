import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const RIVER: Artwork = {
    id: 'river',
    title: 'Meandering River',
    description: 'Water runs fastest around the outside of a bend, where it cuts into the bank, and slowest on the inside, where it drops its sand and mud. As a result the bends keep growing, until the river breaks through a narrow neck of land and abandons a loop as an oxbow lake. The coloured bands are the river\'s former courses, with the oldest the palest. A thousand years take about a minute.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-river')).startRiver,
};
