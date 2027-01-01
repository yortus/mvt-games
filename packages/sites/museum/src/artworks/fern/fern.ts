import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FERN: Artwork = {
    id: 'fern',
    title: 'Fern',
    description: 'The mathematician Michael Barnsley included this fern in his 1988 book Fractals Everywhere. It is made entirely of dots. A rule chosen at random from a set of four gives the position of each new dot from the last, and after many thousands of them the plant appears, every leaflet a small copy of the frond. Slightly different numbers in the rules produce the narrow and barbed varieties. Drag any leaf to bend it, and all the others bend with it.',
    width: 480,
    height: 600,
    costMs: 0.6,
    isAlwaysSharp: true,
    hasUsablePicture: true,
    load: async () => (await import('./start-fern')).startFern,
};
