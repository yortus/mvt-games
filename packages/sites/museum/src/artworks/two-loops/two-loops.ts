import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const TWO_LOOPS: Artwork = {
    id: 'two-loops',
    title: 'Phasing',
    description: 'Both rings play the same twelve notes, but the inner one runs slightly faster and slips ahead. New patterns appear that neither ring plays alone. Steve Reich came across the effect by accident in 1965, when two tape recorders playing the same loop drifted out of step. He used it again in Piano Phase, which two pianists play by hand. Turn either ring to hear other alignments.',
    width: 600,
    height: 600,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-two-loops')).startTwoLoops,
};
