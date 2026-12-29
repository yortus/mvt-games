import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MARBLING: Artwork = {
    id: 'marbling',
    title: 'Marbled Paper',
    description: 'Marbled papers were being made in Persia and Turkey by the sixteenth century, and European bookbinders later used them for endpapers. Colours are dropped onto a bath of thickened water, where they float side by side without mixing, and a comb is drawn through them. A sheet laid on the surface picks up the pattern, which can only be used once. Drag across the bath to comb it yourself.',
    width: 620,
    height: 620,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-marbling')).startMarbling,
};
