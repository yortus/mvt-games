import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const LOCK: Artwork = {
    id: 'lock',
    title: 'Pin Tumbler Lock',
    description: 'Each of the five pins is in two pieces, held down by a spring. A wrong key leaves some of them, shown in red, lying across the edge of the barrel, and it cannot turn. The right key brings every join level with that edge. Linus Yale Senior made locks of this kind in Newport, New York, in the 1840s. His son later gave them the small flat key that most front doors still have. One of the four below fits this lock.',
    width: 1100,
    height: 740,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-lock')).startLock,
};
