import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PINWHEEL: Artwork = {
    id: 'pinwheel',
    title: 'Pinwheel',
    description: 'Isaac Newton solved difficult equations by making a guess and then improving it in steps. Every point in this picture is one such guess, coloured according to the answer it arrives at. In 1879 Arthur Cayley tried to map which guesses lead to which answers and managed it only for the simplest equations. The boundaries he was looking for are the frilled edges seen here. Drag one of the rings to move an answer, or drag the picture itself to turn it.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-pinwheel')).startPinwheel,
};
