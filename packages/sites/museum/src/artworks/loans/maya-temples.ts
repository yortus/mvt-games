import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './maya-temples.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MAYA_TEMPLES: Artwork = {
    id: 'maya-temples',
    title: 'Maya Temples',
    description: 'Three ochre pyramids stand along the foot of this painting, under a sky made of coloured squares. Where the squares are small and narrow the sky seems to curve away, and where they are large it swells towards us, so that it looks more solid than the temples do. Henrique Matos, who was born in Porto, has also studied history and archaeology.',
    width: 600,
    height: 420,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Henrique Matos',
        made: '2007. Painting',
        photo: 'Henrique Matos',
        licence: 'CC BY-SA 3.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Henrique_Matos_2007_Maya_Temples_01.jpg',
        change: 'Reduced',
    },
    load: async () => loadStillPicture(picture, MAYA_TEMPLES),
};
