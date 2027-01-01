import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const GALAXY: Artwork = {
    id: 'galaxy',
    title: 'Spiral Galaxy',
    description: 'Stars near the centre of a galaxy complete an orbit sooner than those further out. If the spiral arms were fixed groups of stars, they would have wound themselves up long ago. In 1964 C. C. Lin and Frank Shu suggested that the arms are waves, which stars enter and leave like cars passing through slow traffic. The controls show both versions. Drag to tilt the galaxy.',
    width: 720,
    height: 640,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-galaxy')).startGalaxy,
};
