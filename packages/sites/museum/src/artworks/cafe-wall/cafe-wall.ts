import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CAFE_WALL: Artwork = {
    id: 'cafe-wall',
    title: 'Café Wall',
    description: 'The grey lines are all level and parallel, although they appear to slope. The pattern takes its name from a tiled café on St Michael\'s Hill in Bristol, where a member of Richard Gregory\'s laboratory noticed it in the 1970s. The effect depends on the mortar. It is strongest when the lines are thin and of a grey between the two tiles, and it disappears when they are black or white. Touch the wall to lay a ruler across it.',
    width: 600,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-cafe-wall')).startCafeWall,
};
