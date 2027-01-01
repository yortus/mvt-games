import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FOUR_COLOURS: Artwork = {
    id: 'four-colours',
    title: 'Four-Colour Map',
    description: 'While colouring a map of the counties of England in 1852, Francis Guthrie noticed that he needed only four colours to keep neighbouring counties different. Whether this was true of every map remained an open question until 1976, when Kenneth Appel and Wolfgang Haken proved it with the help of a computer. The map here is coloured by trial and error. Touch a country to change it, or see how far three colours will go.',
    width: 580,
    height: 560,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-four-colours')).startFourColours,
};
