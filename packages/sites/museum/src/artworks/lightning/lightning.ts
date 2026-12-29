import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const LIGHTNING: Artwork = {
    id: 'lightning',
    title: 'Lightning Strike',
    description: 'Lightning begins with a faint channel of charged air that comes down from the cloud in steps of about fifty metres, dividing as it goes. Once a branch touches the ground a much larger current surges through it, and this is the flash we see. The channel is only a few centimetres wide, but for an instant it is about five times as hot as the surface of the sun. Touch the plain to choose where it strikes.',
    width: 560,
    height: 760,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-lightning')).startLightning,
};
