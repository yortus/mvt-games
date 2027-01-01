import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const LEAF: Artwork = {
    id: 'leaf',
    title: 'Leaf Veins',
    description: 'A growing leaf produces a hormone called auxin, and its veins are thought to extend towards the places where auxin collects. The large veins form first. Smaller ones then branch off to reach the areas still without a supply. The outlines are those of beech, oak and poplar, and in autumn the green lingers longest beside the veins, as it does on many real trees.',
    width: 480,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-leaf')).startLeaf,
};
