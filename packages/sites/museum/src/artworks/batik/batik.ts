import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BATIK: Artwork = {
    id: 'batik',
    title: 'Folded Cloth',
    description: 'In resist dyeing, cloth is folded and bound before it goes into the dye, so the colour reaches some layers and misses others. This pattern comes from folding too, although it is the picture\'s coordinates that are folded. One or two folds are easy to follow, and at sixteen the design is as dense as lace. The three dyes are the traditional plant sources of blue, red and yellow.',
    width: 480,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-batik')).startBatik,
};
