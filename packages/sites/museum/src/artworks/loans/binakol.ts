import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './binakol.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const BINAKOL: Artwork = {
    id: 'binakol',
    title: 'Binakol Blanket',
    description: 'Binakol cloth comes from the north of Luzon, in the Philippines. All its threads are straight and cross at right angles, yet the cloth seems to bulge wherever the squares grow narrow. The name is said to mean spherical. By tradition the pattern, which is often linked to whirlwinds, protects its owner by confusing harmful spirits. This blanket was made by Tinguian weavers, who are also known as the Itneg.',
    width: 450,
    height: 650,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Tinguian weavers, Abra, Philippines',
        made: '20th century. Cotton, woven and embroidered. Honolulu Museum of Art',
        photo: 'Hiart',
        licence: 'CC0',
        licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Binakol,_Northern_Luzon,_Abra,_Tinguian,_20th_century,_III.JPG',
        change: 'Straightened, cropped and reduced',
    },
    load: async () => loadStillPicture(picture, BINAKOL),
};
