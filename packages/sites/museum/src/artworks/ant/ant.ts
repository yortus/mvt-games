import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const ANT: Artwork = {
    id: 'ant',
    title: 'Langton\'s Ant',
    description: 'Christopher Langton, a computer scientist, devised this ant in 1986. On a white square it turns right, on a black square it turns left, and it changes the colour of each square as it leaves. For about ten thousand steps the trail looks like a scribble. The ant then falls into a loop of 104 steps that carries it away in a straight diagonal band. Other settings use more colours. Touch a square to repaint it.',
    width: 560,
    height: 580,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-ant')).startAnt,
};
