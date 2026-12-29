import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TWO_PENS: Artwork = {
    id: 'two-pens',
    title: 'Harmonograph',
    description: 'Harmonographs were a popular novelty in late Victorian drawing rooms. A pen was attached to two pendulums, one swinging from side to side and the other to and fro, and it traced a line that wound inwards as they slowed. The figure depends on how the two speeds compare. A ratio of 2:3, for example, is the same as that of two notes a fifth apart in music.',
    width: 600,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: false,
    load: async () => (await import('./start-two-pens')).startTwoPens,
};
