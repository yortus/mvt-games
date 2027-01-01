import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const STRETCHED_EYE: Artwork = {
    id: 'stretched-eye',
    title: 'Anamorphosis',
    description: 'Seen from the front this eye is drawn out of all proportion. From the footprints on the floor to the left it looks as round as any other. Leonardo da Vinci left two small drawings of the kind, one of them also an eye, and the best known example is the skull across the foot of Hans Holbein\'s The Ambassadors of 1533, which takes shape from close to the right of the painting.',
    width: 1600,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-stretched-eye')).startStretchedEye,
};

/**
 * Where to stand to see the eye, from the middle of the picture: how far to
 * the left, and how far out from the wall. They're in heights of the picture,
 * so they suit any size of it. The picture must hang at eye level.
 */
export const STRETCHED_EYE_VIEWPOINT = { left: 2.15, out: 0.42 } as const;
