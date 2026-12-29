import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FROST: Artwork = {
    id: 'frost',
    title: 'Window Frost',
    description: 'Frost grows where damp air meets very cold glass. Ice forms most readily on whatever already sticks out, so each needle puts out side branches, and these branch in turn. They usually leave at an angle of 60 degrees, a result of the way water molecules lock together as they freeze. Touch the window to melt a patch with your breath.',
    width: 480,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-frost')).startFrost,
};
