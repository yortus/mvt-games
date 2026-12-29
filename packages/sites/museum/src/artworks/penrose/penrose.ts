import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PENROSE: Artwork = {
    id: 'penrose',
    title: 'Penrose Tiling',
    description: 'A floor laid with these two tiles never settles into a repeating pattern, however far it extends. Roger Penrose discovered the arrangement in the 1970s, and it was regarded as a curiosity until 1982, when Dan Shechtman found a metal alloy with its atoms ordered in a similar way. He received a Nobel Prize for the discovery in 2011. Touch the floor to start a new tiling from that point.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-penrose')).startPenrose,
};
