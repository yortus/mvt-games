import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const PRIMES: Artwork = {
    id: 'primes',
    title: 'Ulam Spiral',
    description: 'Stanislaw Ulam drew the first of these in 1963 to pass the time during a long lecture. He wrote out the whole numbers in a square spiral, circled the primes, and was surprised to see them falling along diagonal lines. Mathematicians can explain this only in part. The longest diagonal appears when the count starts at 41, and matches a formula published by Leonhard Euler in 1772. Touch a dot to see its number.',
    width: 540,
    height: 600,
    costMs: 0.3,
    hasUsablePicture: true,
    load: async () => (await import('./start-primes')).startPrimes,
};
