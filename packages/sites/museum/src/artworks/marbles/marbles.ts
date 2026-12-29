import type { Artwork } from '../artwork';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MARBLES: Artwork = {
    id: 'marbles',
    title: 'Binary Marble Counter',
    description: 'Each of the eight gates is either open or closed. An open gate drops the marble and closes after it, and a closed gate lets the marble roll over and then opens. If a closed gate is read as 1 and an open gate as 0, the row gives the number of marbles in binary. Gottfried Leibniz sketched out a calculating machine using marbles and binary numbers in 1679, though he never built it. Touch the board to add a marble.',
    width: 620,
    height: 540,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-marbles')).startMarbles,
};
