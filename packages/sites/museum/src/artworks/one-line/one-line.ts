import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const ONE_LINE: Artwork = {
    id: 'one-line',
    title: 'Hilbert Curve',
    description: 'David Hilbert published this curve in 1891. It is a single line, with a beginning and an end, that never crosses itself. At every stage it is replaced by four smaller copies joined together, which roughly doubles its length and brings it closer to each point in the square. The small lights travel along it from one end to the other. Curves of this type are used today to index maps in databases.',
    width: 540,
    height: 540,
    costMs: 0.2,
    hasUsablePicture: false,
    load: async () => (await import('./start-one-line')).startOneLine,
};
