import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const INK_WASH: Artwork = {
    id: 'ink-wash',
    title: 'Hills in Mist',
    description: 'Chinese painters have made landscapes with nothing but black ink and water for over a thousand years. Distant hills are painted with the most water and the least ink, and the mist between them is bare paper. A handscroll like this was kept rolled up and viewed on a table, about a shoulder\'s width at a time. Drag the picture sideways to continue along it.',
    width: 1200,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-ink-wash')).startInkWash,
};
