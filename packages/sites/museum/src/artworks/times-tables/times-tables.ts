import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TIMES_TABLES: Artwork = {
    id: 'times-tables',
    title: 'Times Tables',
    description: 'The dots around the circle are numbered, and a straight line runs from each to the dot with twice its number, carrying on round the circle where necessary. Together the lines outline a heart-shaped curve called a cardioid. The three times table gives a curve with two lobes, the nephroid, which can often be seen as a bright line at the bottom of a coffee cup. Use the slider to move between tables.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-times-tables')).startTimesTables,
};
