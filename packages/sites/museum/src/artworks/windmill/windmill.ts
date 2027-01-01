import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const WINDMILL: Artwork = {
    id: 'windmill',
    title: 'Windmill at Dusk',
    description: 'Watch the sails for a minute and they will probably seem to change direction. In silhouette nothing shows whether the mill is facing toward us or away, so both readings fit equally well and the mind moves between them. Robert Smith described the effect in a book on optics in 1738, having noticed that distant windmills did it. With a little light on the mill the question is settled, and the sails keep to one direction.',
    width: 480,
    height: 480,
    costMs: 0.1,
    hasUsablePicture: false,
    load: async () => (await import('./start-windmill')).startWindmill,
};
