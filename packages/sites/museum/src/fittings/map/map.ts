import type { Artwork } from '../../artworks';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The map on the entrance's wall. */
export const MAP: Artwork = {
    id: 'map',
    title: 'Map',
    description: 'The museum has eight galleries on three floors. The main staircase leads up to the first floor, and the stairs to the lower floor start in this hall. Press a gallery to go to it. The arrow shows where you are and which way you are facing.',
    width: 900,
    height: 760,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-map')).startMap,
};
