import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FIREFLIES: Artwork = {
    id: 'fireflies',
    title: 'Fireflies',
    description: 'In parts of Southeast Asia, and in the Great Smoky Mountains of Tennessee, fireflies gather in their thousands and flash in unison. European travellers described the sight in the seventeenth century, yet some scientists were still dismissing it as an illusion in the early twentieth. Each insect keeps its own rhythm and shifts it slightly on seeing a neighbour flash. Touch the wood to disturb the nearest ones.',
    width: 900,
    height: 600,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-fireflies')).startFireflies,
};
