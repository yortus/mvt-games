import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CLOTH: Artwork = {
    id: 'cloth',
    title: 'Woven Automaton',
    description: 'Every row of this cloth is woven from the one above it. A thread takes its colour from its three nearest neighbours in that row, according to the eight cases shown in the strip below. Stephen Wolfram studied all 256 possible sets of rules in the 1980s. Rule 90 gives nested triangles, while rule 30 is so irregular that it has been used to generate random numbers. Touch one of the eight cases to change it.',
    width: 560,
    height: 620,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-cloth')).startCloth,
};
