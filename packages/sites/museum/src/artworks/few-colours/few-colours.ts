import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FEW_COLOURS: Artwork = {
    id: 'few-colours',
    title: 'Sunset with Few Colours',
    description: 'The same evening is painted again and again, with as few as two colours and as many as 256. The strip at the bottom shows them. Where there are too few, squares of two colours are mixed, and from a few steps back they look like a third. Robert Floyd and Louis Steinberg published the scattered way of mixing in 1976, and printers still use it. Touch the picture for a magnifying glass.',
    width: 800,
    height: 640,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-few-colours')).startFewColours,
};
