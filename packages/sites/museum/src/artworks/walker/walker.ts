import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WALKER: Artwork = {
    id: 'walker',
    title: 'Walking Machine',
    description: 'Since 1990 the Dutch artist Theo Jansen has been building animals that walk along the beach in the wind. He used a computer to breed their legs, keeping the best of each generation, until it found one whose foot stays level while it is on the ground. This machine has legs to his measurements, and the dots show the path of each foot. Turn the wheel to walk it by hand. With a longer or a shorter red rod, it limps.',
    width: 1080,
    height: 720,
    costMs: 0.5,
    hasUsablePicture: true,
    load: async () => (await import('./start-walker')).startWalker,
};
