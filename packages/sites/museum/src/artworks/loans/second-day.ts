import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './second-day.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SECOND_DAY: Artwork = {
    id: 'second-day',
    title: 'The Second Day',
    description: 'The original of this round painting is two metres across. Long, narrow triangles run to points near its edge, and wherever two of them cross the colour changes, as if both were cut from glass. Jacob Wexler was born in Latvia, trained in Hamburg, and emigrated in the 1930s. In 1948 Wexler was one of the founders of New Horizons, a group of abstract painters in Israel.',
    width: 500,
    height: 500,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Jacob Wexler',
        made: '1974. Acrylic on panel, 200 cm across',
        photo: 'Iawexler',
        licence: 'CC BY-SA 4.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:1974_The_Second_Day.jpg',
        change: 'Reduced',
    },
    load: async () => loadStillPicture(picture, SECOND_DAY),
};
