import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BEAM: Artwork = {
    id: 'beam',
    title: 'The Beam',
    description: 'The picture on a glass television was drawn by a single spot of light. It crossed the screen line by line, about 15,700 lines a second, and the coating behind the glass glowed for a moment after it had passed. Here the spot is slowed 2,000 times. A magnet bends the beam that makes it, as Nam June Paik showed with Magnet TV in 1965, and touching the screen does the same.',
    width: 800,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-beam')).startBeam,
};
