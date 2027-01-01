import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SPIRALS: Artwork = {
    id: 'spirals',
    title: 'Rock, Paper, Scissors',
    description: 'The picture is divided into thousands of small squares, each playing rock, paper, scissors against its neighbours. A square that is beaten often enough changes to the winning side. None of the three ever wins outright, and they end up chasing one another in spirals. Very similar spirals occur in certain chemical reactions and, dangerously, in the muscle of the heart. Touch the picture to disturb it.',
    width: 600,
    height: 560,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-spirals')).startSpirals,
};
