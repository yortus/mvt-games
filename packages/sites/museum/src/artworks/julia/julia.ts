import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const JULIA: Artwork = {
    id: 'julia',
    title: 'Julia Set',
    description: 'Gaston Julia was 25 when he published his study of these shapes in 1918. He had no means of seeing them in any detail, and they were little known until computers could draw them. Each point is squared, added to a fixed number, and squared again, many times over. The colours record how quickly it escapes. Drag across the picture to change the fixed number.',
    width: 640,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-julia')).startJulia,
};
