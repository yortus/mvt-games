import type { ArcadeEntry } from '@mvtjs/site-kit/entry-types';
import thumbnail from './thumbnail.webp';

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

/** Paddock, as the puzzles site lists it. Its code loads on launch, from `load.ts`, and its long text after the page's first paint, from `details.ts`. */
export const entry: ArcadeEntry = {
    id: 'paddock',
    name: 'Paddock',
    summary: 'Fence a new paddock every day, at four levels, up to 25 by 25. One loop of fence, and the numbers count the fence round each square.',
    tags: ['puzzle'],
    screenWidth: 540,
    screenHeight: 768,
    thumbnail,
    // The paddock in its window
    thumbnailCrop: { x: 18, y: 76, width: 504, height: 590 },
    // The top of the paddock: what a square crop of its picture keeps in view
    thumbnailFocus: { x: 270, y: 76 },
    // Green, like the pasture inside the fence
    cardColor: 'mint',
    loadDetails: async () => (await import('./details')).details,
    load: async () => (await import('./load')).load(),
};
