import type { Artwork } from '../artwork';
import { loadStillPicture } from './load-still-picture';
import picture from './viagem-ao-infinito.webp';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const VIAGEM_AO_INFINITO: Artwork = {
    id: 'viagem-ao-infinito',
    title: 'Viagem ao Infinito',
    description: 'The title is Portuguese for Journey to the Infinite. Hundreds of small squares, each a little narrower or more tilted than its neighbour, make a flat surface appear to swell and sink. On the left they are swept up into a wheel of loose, wet colour. Henrique Matos was born in Porto in 1961, and names Escher, Vasarely and Bridget Riley as influences.',
    width: 600,
    height: 400,
    costMs: 0,
    hasUsablePicture: false,
    loan: {
        maker: 'Henrique Matos',
        made: '2006. Painting',
        photo: 'Henrique Matos',
        licence: 'CC BY-SA 3.0',
        licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
        source: 'Wikimedia Commons',
        sourceUrl: 'https://commons.wikimedia.org/wiki/File:Henrique_Matos_2006_Viagem_ao_infinito_01.jpg',
        change: 'Reduced',
    },
    load: async () => loadStillPicture(picture, VIAGEM_AO_INFINITO),
};
