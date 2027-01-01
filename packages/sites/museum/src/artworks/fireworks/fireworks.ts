import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FIREWORKS: Artwork = {
    id: 'fireworks',
    title: 'Fireworks',
    description: 'The burning pellets inside a firework shell are known as stars. They are thrown out in every direction at the same speed, which is why the burst stays round as it sinks. Metal salts give them their colours: strontium for red, barium for green and copper for blue, the hardest of the three to make well. Touch the sky to launch a shell.',
    width: 960,
    height: 540,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-fireworks')).startFireworks,
};
