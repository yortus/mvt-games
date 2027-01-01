import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const ENDLESS_STAIRS: Artwork = {
    id: 'endless-stairs',
    title: 'Shepard Scale',
    description: 'The notes seem to climb for ever, but after twelve steps they are back where they began. Each step sounds the same note in eight octaves, the middle ones loud and the outer ones faint, as the chart below shows. Roger Shepard, who made the scale at Bell Labs in 1964, compared it to the staircase that never ends. Lionel and Roger Penrose had published that drawing in 1958. Touch a step to send the ball there.',
    width: 640,
    height: 600,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-endless-stairs')).startEndlessStairs,
};
