import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const ENDLESS_FLOOR: Artwork = {
    id: 'endless-floor',
    title: 'Hyperbolic Tiling',
    description: 'All of the tiles are the same size. They cover a hyperbolic surface, one that ruffles like the edge of a kale leaf and has far more room on it than a flat sheet. To fit such a surface into a circle, tiles towards the rim have to be drawn smaller and smaller. This kind of map is named after Henri Poincaré, who worked with it in the 1880s. Drag to move across the floor.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-endless-floor')).startEndlessFloor,
};
