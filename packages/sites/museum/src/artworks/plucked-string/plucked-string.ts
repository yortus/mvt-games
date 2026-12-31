import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PLUCKED_STRING: Artwork = {
    id: 'plucked-string',
    title: 'Plucked String',
    description: 'A string moves as a whole, in halves, in thirds and in ever smaller parts, all at once. The ear takes these harmonics together as one note with a certain tone. The bars show how strong each harmonic is. Pull the string aside and let go. Near one end the tone is thin and bright. In the middle it is hollow, because every second harmonic is missing. The motion is slowed down more than a hundred times.',
    width: 720,
    height: 480,
    costMs: 0.2,
    hasUsablePicture: true,
    load: async () => (await import('./start-plucked-string')).startPluckedString,
};
