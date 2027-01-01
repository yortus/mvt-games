import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const LIFE: Artwork = {
    id: 'life',
    title: 'Conway\'s Life',
    description: 'John Conway worked out these rules by hand, using counters on a board, and they became famous when Martin Gardner described them in Scientific American in October 1970. A live square survives if it has two or three live neighbours. An empty square comes to life if it has exactly three. Enthusiasts have been collecting the patterns that crawl, blink and grow ever since. Drag across the wall to add live squares.',
    width: 1440,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-life')).startLife,
};
