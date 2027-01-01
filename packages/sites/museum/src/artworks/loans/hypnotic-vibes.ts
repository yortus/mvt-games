import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './hypnotic-vibes.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const HYPNOTIC_VIBES: Artwork = {
    id: 'hypnotic-vibes',
    title: 'Hypnotic Vibes',
    description: 'Rest your eyes on the middle of the sunburst, then let them wander, and the red rays begin to beat. Fine zigzags in two strong colours have this effect on most people. The small movements that our eyes make all the time are thought to play a part in it. Gianni Sarcone, an Italian artist born in Switzerland, has made and written about optical illusions for many years.',
    width: 400,
    height: 400,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Gianni Sarcone',
        made: '1997. Mixed media, 70 × 70 cm. Museum of Illusions, Ljubljana',
        photo: 'Ruotailfoglio',
        licence: 'CC BY-SA 4.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gianni_Sarcone,_1997,_Hypnotic_Vibes,_mixed_media,_70_x_70_cm,_Museum_of_Illusions,_Ljubljana.jpg',
        change: 'Straightened and cropped',
    },
    load: async () => loadStillPicture(picture, HYPNOTIC_VIBES),
};
