import type { ArcadeEntry } from '@mvtjs/site-kit/entry-types';
import thumbnail from './thumbnail.webp';

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

/** Hedgerow, as the puzzles site lists it. Its code loads on launch, from `load.ts`, and its long text after the page's first paint, from `details.ts`. */
export const entry: ArcadeEntry = {
    id: 'hedgerow',
    name: 'Hedgerow',
    summary: 'Plant a hedge round a new field every day, at four levels, from gentle to fiendish. One loop, and each number counts the hedge round its square.',
    tags: ['puzzle'],
    screenWidth: 540,
    screenHeight: 768,
    thumbnail,
    // The field in its window
    thumbnailCrop: { x: 18, y: 76, width: 504, height: 590 },
    // The top of the field: what a square crop of its picture keeps in view
    thumbnailFocus: { x: 270, y: 76 },
    // Green, like the hedge
    cardColor: 'mint',
    loadDetails: async () => (await import('./details')).details,
    load: async () => (await import('./load')).load(),
};
