import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const AURORA: Artwork = {
    id: 'aurora',
    title: 'Aurora',
    description: 'The sun gives off a constant stream of charged particles. The earth\'s magnetic field steers some of them towards the poles, where they strike the upper atmosphere and make it glow, green or red in the case of oxygen. The tall rays follow the lines of the magnetic field. During the great solar storm of September 1859 the lights were seen as far south as Cuba. Touch the curtain to send a ripple along it.',
    width: 960,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-aurora')).startAurora,
};
