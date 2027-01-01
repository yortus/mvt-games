import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const DRIPS: Artwork = {
    id: 'drips',
    title: 'Poured Enamel',
    description: 'The canvas lies flat on the floor and the paint runs out of a hole in a swinging can. Its lines are thin where the can moves quickly and pool where it slows at the end of a swing. Household enamel suits this method because it is more fluid than oil paint. Drag to move the can by hand.',
    width: 760,
    height: 560,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-drips')).startDrips,
};
