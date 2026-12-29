import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const SCOPE: Artwork = {
    id: 'scope',
    title: 'Lissajous Figures',
    description: 'Jules Antoine Lissajous made these figures in Paris in the 1850s by bouncing a beam of light off two vibrating tuning forks. One note moves the spot from side to side and the other moves it up and down. When the notes are exactly in tune the figure stands still, and when they are slightly out it seems to turn over in space. Drag the screen to turn it by hand.',
    width: 600,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-scope')).startScope,
};
