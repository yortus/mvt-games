import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CREATURE: Artwork = {
    id: 'creature',
    title: 'Sixteen by Sixteen',
    description: 'Many early arcade machines drew their characters in a square of sixteen pixels by sixteen, often in only three colours. One pixel could be a whole eye. This creature is drawn once, on the grid, and the computer makes it walk by lifting its legs in turn. The herd uses the same drawing with other colours put in. Choose a colour below the grid and draw on it, and all of them change as they walk.',
    width: 800,
    height: 640,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-creature')).startCreature,
};
