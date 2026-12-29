import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const LANDSCAPE: Artwork = {
    id: 'landscape',
    title: 'Cottage by a River',
    description: 'Students of oil painting are often told to start with the biggest brush they own. This picture is painted in that way, beginning with broad areas of light and dark. It is then worked over with smaller and smaller brushes, the finest being kept for the edges, the cottage roof and the trees along the water. The season can be changed, and each canvas shows a different view.',
    width: 960,
    height: 640,
    costMs: 0.2,
    hasUsablePicture: false,
    load: async () => (await import('./start-landscape')).startLandscape,
};
