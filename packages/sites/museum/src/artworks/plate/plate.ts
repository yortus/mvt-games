import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PLATE: Artwork = {
    id: 'plate',
    title: 'Chladni Figures',
    description: 'In 1787 the German physicist Ernst Chladni sprinkled sand on a metal plate and drew a violin bow along its edge. The sand jumped away from the parts that shook and settled along the lines that kept still. Each note has a figure of its own, and higher notes have more lines. Violin makers have used the method to test an instrument\'s wood. Hold a finger on the plate to make one of the lines pass through it.',
    width: 600,
    height: 600,
    costMs: 0.4,
    hasUsablePicture: true,
    load: async () => (await import('./start-plate')).startPlate,
};
