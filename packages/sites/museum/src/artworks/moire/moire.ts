import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MOIRE: Artwork = {
    id: 'moire',
    title: 'Moiré',
    description: 'Two sheets printed with the same fine pattern lie one on top of the other. Where the lines nearly agree they form broad bands, and a small movement of one sheet sends the bands a long way. The word is French for watered silk, a cloth pressed so that its ribs make ripples of this sort. The bands also turn up, unwanted, in printed photographs and on television. Drag the upper sheet to move it.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-moire')).startMoire,
};
