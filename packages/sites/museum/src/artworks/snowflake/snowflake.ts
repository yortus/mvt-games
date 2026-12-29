import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SNOWFLAKE: Artwork = {
    id: 'snowflake',
    title: 'Koch Snowflake',
    description: 'In 1904 the Swedish mathematician Helge von Koch described the crinkled line that forms each side of this shape, and others later joined three of them into a snowflake. A small triangle is added to the middle of each side of a larger one, then to each of the new sides, and so on. In the usual version every step makes the outline a third longer, so its length has no limit, although the area inside always stays small enough to fit in the frame. The slider makes the points sharper or flatter.',
    width: 540,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: false,
    load: async () => (await import('./start-snowflake')).startSnowflake,
};
