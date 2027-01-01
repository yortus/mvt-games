import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BLOCK_PORTRAIT: Artwork = {
    id: 'block-portrait',
    title: 'Block Portrait',
    description: 'From the doorway this is a cat. Close to, it is a wall of patterned tiles, and the cat is hard to find in them. Each tile averages out to one flat colour, which is all that carries over a distance. Leon Harmon of Bell Laboratories made a portrait of Abraham Lincoln from plain grey squares for Scientific American in 1973, and Salvador Dalí painted his own version of it. Half closing your eyes has the same effect as walking away.',
    width: 600,
    height: 750,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-block-portrait')).startBlockPortrait,
};
