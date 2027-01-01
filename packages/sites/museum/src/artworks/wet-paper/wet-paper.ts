import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WET_PAPER: Artwork = {
    id: 'wet-paper',
    title: 'Wet-in-Wet',
    description: 'Watercolourists use this name for painting onto paper that is still damp. The colour spreads as far as the water does, and the painter has only partial control over where it stops. On dry paper the edges are firmer. A patch of paint there dries from the outside in, drawing pigment to its edge and leaving a dark rim, just as spilt coffee does on a table. Touch the paper to add a drop of colour.',
    width: 750,
    height: 560,
    costMs: 0.5,
    hasUsablePicture: true,
    load: async () => (await import('./start-wet-paper')).startWetPaper,
};
