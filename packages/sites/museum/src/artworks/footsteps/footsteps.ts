import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FOOTSTEPS: Artwork = {
    id: 'footsteps',
    title: 'Footsteps Illusion',
    description: 'The blue and yellow bars slide along together at one steady speed. Over the stripes they seem to take turns, like a pair of feet. Stuart Anstis published the effect in 2003. A dark blue edge almost disappears against a black stripe, as a yellow one does against white, and an edge that is hard to see appears to slow down. Drivers misjudge their speed in fog for a similar reason. Hold a hand on the picture to take the stripes away.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-footsteps')).startFootsteps,
};
