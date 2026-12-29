import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SNOWFLAKE: Artwork = {
    id: 'snowflake',
    title: 'Koch Snowflake',
    description: 'The Swedish mathematician Helge von Koch described this curve in 1904. A small triangle is added to the middle of each side of a larger one, then to each of the new sides, and so on. Every step makes the outline a third longer, so its length has no limit, although the area inside always stays small enough to fit in the frame. The slider makes the points sharper or flatter.',
    width: 540,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: false,
    load: async () => (await import('./start-snowflake')).startSnowflake,
};
