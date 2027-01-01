import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const COATS: Artwork = {
    id: 'coats',
    title: 'Animal Markings',
    description: 'Alan Turing, better known for his work on codes and computers, published a theory of natural patterns in 1952. He imagined two chemicals spreading through living tissue at different speeds. In an animal\'s skin, one might produce colour while the other, which travels faster, suppresses it. Depending on the balance between them, the skin settles into spots, stripes or the network seen on a giraffe. Touch the coat to start a new spot.',
    width: 520,
    height: 560,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-coats')).startCoats,
};
