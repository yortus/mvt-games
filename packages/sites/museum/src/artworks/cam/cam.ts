import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CAM: Artwork = {
    id: 'cam',
    title: 'Cam and Follower',
    description: 'As the cam turns, the rod that rests on it rises and falls, and works the wings of the bird. The pen draws the same movement on paper. Clockwork figures were once programmed with cams. The Writer, made in the Swiss workshop of Pierre Jaquet-Droz by 1774, can be set to write any message of up to forty letters, and it still works. Pull the edge of this cam to change its shape.',
    width: 820,
    height: 780,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-cam')).startCam,
};
