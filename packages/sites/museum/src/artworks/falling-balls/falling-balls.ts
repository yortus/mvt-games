import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FALLING_BALLS: Artwork = {
    id: 'falling-balls',
    title: 'Falling Balls',
    description: 'Every bar here is tuned by its length alone, like the bars of a simple xylophone. The pitch rises steeply as a bar gets shorter: one half as long sounds two octaves higher. The balls fall under gravity, and the tune depends on where the bars are. Draw across the board to add a bar of your own, or touch it once to drop a ball. When the board is full, the oldest bar makes way.',
    width: 720,
    height: 540,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-falling-balls')).startFallingBalls,
};
