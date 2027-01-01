import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './hold-on-tight.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const HOLD_ON_TIGHT: Artwork = {
    id: 'hold-on-tight',
    title: 'Hold on Tight',
    description: 'The blue drops seem to drift a little up and down, and the thin yellow lines between the rows appear to waver. Look straight at any one drop and it settles, while those at the edge of your sight carry on. Each drop is pale along one side and dark along the other. Rows of shapes shaded in this way are often seen as moving, although why they are is still being studied.',
    width: 400,
    height: 400,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Gianni Sarcone',
        made: '2003. Mixed media, 76 × 76 cm. Museum of Illusions, Kuala Lumpur',
        photo: 'Ruotailfoglio',
        licence: 'CC BY-SA 4.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gianni_Sarcone,_2003,_Hold_on_Tight,_mixed_media,_76_x_76_cm,_Museum_of_Illusions,_Kuala_Lumpur.jpg',
        change: 'Straightened and cropped',
    },
    load: async () => loadStillPicture(picture, HOLD_ON_TIGHT),
};
