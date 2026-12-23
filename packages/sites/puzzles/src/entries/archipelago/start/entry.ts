import type { ArcadeEntry } from '@mvtjs/site-kit/entry-types';
import thumbnail from './thumbnail.webp';

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

/** Archipelago, as the puzzles site lists it. Its code loads on launch, from `load.ts`, and its long text after the page's first paint, from `details.ts`. */
export const entry: ArcadeEntry = {
    id: 'archipelago',
    name: 'Archipelago',
    summary: 'Bridge a new sea of islands every day, at four levels, from gentle to fiendish. Each number says how many bridges reach its island, and they must join every one.',
    tags: ['puzzle'],
    screenWidth: 540,
    screenHeight: 768,
    thumbnail,
    // The sea in its window
    thumbnailCrop: { x: 18, y: 76, width: 504, height: 590 },
    // The top of the sea: what a square crop of its picture keeps in view
    thumbnailFocus: { x: 270, y: 76 },
    // Blue, like the sea
    cardColor: 'sky',
    loadDetails: async () => (await import('./details')).details,
    load: async () => (await import('./load')).load(),
};
