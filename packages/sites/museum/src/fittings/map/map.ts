import type { Artwork } from '../../artworks';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The map on the entrance's wall. */
export const MAP: Artwork = {
    id: 'map',
    title: 'Map',
    description: 'The museum has seven galleries on two floors, joined by the main staircase. Press a gallery to go to it. The arrow shows where you are and which way you are facing.',
    width: 900,
    height: 520,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-map')).startMap,
};
