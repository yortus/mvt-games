import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const CLOCK: Artwork = {
    id: 'clock',
    title: 'Escapement',
    description: 'A pendulum takes nearly the same time over every swing, which makes it a good timekeeper. At each swing the anchor lets the wheel move on by half a tooth, and the clock ticks. The tooth gives the pendulum a small push as it goes by, to keep it swinging. The London clockmaker William Clement was selling clocks with an anchor like this one by about 1680. Hold the pendulum to stop it.',
    width: 640,
    height: 930,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-clock')).startClock,
};
