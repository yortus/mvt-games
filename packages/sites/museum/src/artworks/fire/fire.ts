import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FIRE: Artwork = {
    id: 'fire',
    title: 'Camp Fire',
    description: 'The computer has no drawing of a flame to work from. Thirty times a second, each square takes its heat from the squares just below it and loses a little on the way, and the heat is then shown as a colour. Programmers in the 1990s wrote fires like this to impress one another, some of them in a few hundred bytes. Touch the picture anywhere to set light to it.',
    width: 800,
    height: 640,
    costMs: 0.5,
    hasUsablePicture: true,
    load: async () => (await import('./start-fire')).startFire,
};
