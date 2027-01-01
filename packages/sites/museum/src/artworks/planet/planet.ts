import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PLANET: Artwork = {
    id: 'planet',
    title: 'Imaginary Planet',
    description: 'The mountains, coasts and clouds were all made from random numbers, smoothed so that each blends into the next and then layered from coarse to fine. Ken Perlin developed the technique in the 1980s and was given an Academy Award for it in 1997, by which time it was widely used in films. Drag to turn the planet, or raise the sea to flood the lowlands.',
    width: 540,
    height: 540,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-planet')).startPlanet,
};
