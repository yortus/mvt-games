import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WATERFALL: Artwork = {
    id: 'waterfall',
    title: 'Waterfall, Standing Still',
    description: 'No square in this picture ever moves. Each one holds a number, and the strip below shows which colour each number stands for. The water\'s colours are passed along that list a few times a second, and the eye sees them fall. Games of the 1980s and 1990s made rivers and rain this way, because changing a dozen colours was far quicker than drawing the screen again. Touch the picture to pick out all the squares that share a number.',
    width: 800,
    height: 640,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-waterfall')).startWaterfall,
};
