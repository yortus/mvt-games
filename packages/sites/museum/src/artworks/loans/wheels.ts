import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './wheels.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WHEELS: Artwork = {
    id: 'wheels',
    title: 'Wheels',
    description: 'Two wheels overlap at the top of this canvas, and a ribbon of red and blue swings down from them to a third. It dates from the years when paintings that play on the eye were at their most popular. Time magazine had called them op art in 1964, and the following year the Museum of Modern Art in New York gave them a large exhibition, The Responsive Eye.',
    width: 400,
    height: 569,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Jacob Wexler',
        made: '1968. Acrylic on canvas, 131 × 92 cm',
        photo: 'Iawexler',
        licence: 'CC BY-SA 4.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:1968_Wheels.jpg',
        change: 'Reduced',
    },
    load: async () => loadStillPicture(picture, WHEELS),
};
