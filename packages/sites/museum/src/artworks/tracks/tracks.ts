import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TRACKS: Artwork = {
    id: 'tracks',
    title: 'Bubble Chamber',
    description: 'Donald Glaser invented the bubble chamber in 1952. Subatomic particles are far too small to see, but when one crosses a tank of liquid on the point of boiling it leaves a trail of bubbles that can be photographed. A magnet bends positive and negative particles in opposite directions, and slow ones more tightly than fast ones. Several new particles were identified from photographs like this. Touch the chamber to cause a collision.',
    width: 680,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-tracks')).startTracks,
};
