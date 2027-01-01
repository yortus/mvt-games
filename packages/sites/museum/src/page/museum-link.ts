import { EXHIBITS, type HungArtwork, LAST_TICKET } from '../data';

// A link to a museum has its ticket's number: `?ticket=1234`. One that opens
// in front of an exhibit has the exhibit's id too: `?ticket=1234&exhibit=fern`.

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns the ticket in a page's address, or undefined if it has none, or one that no machine sells. */
export function findTicketInLink(link: string): number | undefined {
    const text = new URL(link).searchParams.get('ticket') ?? '';
    const ticket = /^\d{1,5}$/.test(text) ? Number(text) : 0;
    return ticket >= 1 && ticket <= LAST_TICKET ? ticket : undefined;
}

/** Returns the exhibit in a page's address, or undefined if it has none, or one that isn't in the museum. */
export function findExhibitInLink(link: string): HungArtwork | undefined {
    const id = new URL(link).searchParams.get('exhibit');
    return EXHIBITS.find(({ artwork }) => artwork.id === id);
}

/**
 * Returns the address of the museum that `ticket` shows, on the page at
 * `link`. It opens in front of an exhibit, if it's passed the exhibit's id,
 * and otherwise at the entrance.
 */
export function createMuseumLink(link: string, ticket: number, exhibitId?: string): string {
    const url = new URL(link);
    url.searchParams.set('ticket', String(ticket));
    if (exhibitId === undefined) url.searchParams.delete('exhibit');
    else url.searchParams.set('exhibit', exhibitId);
    url.hash = '';
    return url.href;
}
