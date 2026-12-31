import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MEMORY: Artwork = {
    id: 'memory',
    title: 'Town in One Kilobyte',
    description: 'Home computers and games consoles once had too little memory for a whole picture. They kept a few dozen small tiles, like the ones along the bottom here, and a list of which tile went where. This town has 240 places but only 32 tiles, and fits in a thousand bytes. Touch a window to disturb its tile, and every window in the town is damaged in the same way. Left alone, it is mended a piece at a time.',
    width: 800,
    height: 640,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-memory')).startMemory,
};
