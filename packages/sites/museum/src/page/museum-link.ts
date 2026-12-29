import { LAST_TICKET } from '../data';

// A link to a museum has its ticket's number: `?ticket=1234`.

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the ticket in a page's address, or undefined if it has none, or one that no machine sells. */
export function findTicketInLink(link: string): number | undefined {
    const text = new URL(link).searchParams.get('ticket') ?? '';
    const ticket = /^\d{1,5}$/.test(text) ? Number(text) : 0;
    return ticket >= 1 && ticket <= LAST_TICKET ? ticket : undefined;
}

/** Returns the address of the museum that `ticket` shows, on the page at `link`. */
export function createMuseumLink(link: string, ticket: number): string {
    const url = new URL(link);
    url.searchParams.set('ticket', String(ticket));
    url.hash = '';
    return url.href;
}
