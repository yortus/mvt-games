import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TWO_PENS: Artwork = {
    id: 'two-pens',
    title: 'Harmonograph',
    description: 'Harmonographs were a popular novelty in late Victorian drawing rooms. In the simplest kind, one pendulum swung a pen from side to side while another moved the paper to and fro beneath it, and the line wound inwards as they slowed. The figure depends on how the two speeds compare. A ratio of 2:3, for example, is the same as that of two notes a fifth apart in music. Pull the pen away from the middle and release it to begin a drawing of your own.',
    width: 600,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-two-pens')).startTwoPens,
};
