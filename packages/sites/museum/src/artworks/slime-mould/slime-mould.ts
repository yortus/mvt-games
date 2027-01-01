import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SLIME_MOULD: Artwork = {
    id: 'slime-mould',
    title: 'Slime Mould',
    description: 'This organism, Physarum polycephalum, lives on damp forest floors. Although it can cover an area larger than a hand, it consists of a single cell. It spreads out to search for food and then keeps only the most useful connections. In 2010 a team in Japan placed oat flakes at the positions of towns around Tokyo, and within about a day the mould had linked them in a network much like the railway. Touch the ground to leave a crumb.',
    width: 520,
    height: 520,
    costMs: 0.4,
    hasUsablePicture: true,
    load: async () => (await import('./start-slime-mould')).startSlimeMould,
};
