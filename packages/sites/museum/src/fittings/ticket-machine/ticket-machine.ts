import type { Artwork } from '../../artworks';

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The machine on the desk. */
export const TICKET_MACHINE: Artwork = {
    id: 'ticket-machine',
    title: 'Ticket Machine',
    description: 'Every ticket has a number between 1 and 9999, and this number decides how each work in the museum will look. Visitors with the same number see the same museum. Press the coin for a ticket, and again if you would like a different one.',
    width: 420,
    height: 540,
    costMs: 0.1,
    hasUsablePicture: true,
    load: async () => (await import('./start-ticket-machine')).startTicketMachine,
};
