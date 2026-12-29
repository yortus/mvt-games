import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const THREADS: Artwork = {
    id: 'threads',
    title: 'Sorted Threads',
    description: 'The threads enter on the left in random order and leave on the right in the order of the spectrum. Wherever two of them cross, a sorting method has compared them and made them change places. Bubble sort swaps only neighbouring threads, giving a regular but slow weave. Quicksort, published by Tony Hoare in 1961, begins with much longer jumps and is still in everyday use. Touch the threads to sort a smaller set by hand.',
    width: 640,
    height: 540,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-threads')).startThreads,
};
