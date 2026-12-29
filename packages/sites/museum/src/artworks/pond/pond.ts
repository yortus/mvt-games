import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const POND: Artwork = {
    id: 'pond',
    title: 'Rain on a Pond',
    description: 'Rings from two raindrops can cross and carry on unchanged. The water itself hardly travels at all, and a floating leaf would simply bob up and down as they went by. Light bends as it passes through the moving surface, which makes the stones on the bottom appear to wobble. The fish expect to be fed, and will come if you touch the water.',
    width: 560,
    height: 560,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-pond')).startPond,
};
