import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const STARS: Artwork = {
    id: 'stars',
    title: 'Star Pattern',
    description: 'Patterns of interlacing stars are found on buildings from Spain to Central Asia. E. H. Hankin, a bacteriologist who had worked in India, published one way of drawing them in 1925. Begin with a grid of plain shapes such as octagons and squares, draw a pair of lines through the middle of every edge, and extend them until they meet. Then remove the grid. A small change of angle alters every star at once.',
    width: 480,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-stars')).startStars,
};
