import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './optical-motion.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const OPTICAL_MOTION: Artwork = {
    id: 'optical-motion',
    title: 'Optical Motion VII: Journey into Space',
    description: 'Most of this canvas is chequerwork, squeezed and stretched until it seems to fold into valleys. A tilted square frame is set into it like a window, with a small ringed disc floating inside. It is painted in oils, and up close the edges of the squares turn out to be softer than they look from across the room. It was made ten years after the same artist\'s Viagem ao Infinito, which hangs in the Chaos corridor.',
    width: 586,
    height: 480,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Henrique Matos',
        made: '2016. Oil on canvas',
        photo: 'Henrique Matos',
        licence: 'CC BY-SA 4.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:2016_Henrique_Matos_Optical_Motion_VII_02.jpg',
        change: 'Reduced',
    },
    load: async () => loadStillPicture(picture, OPTICAL_MOTION),
};
