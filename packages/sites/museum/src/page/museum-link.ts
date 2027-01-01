import { EXHIBITS, GALLERIES, type Gallery, type HungArtwork, LAST_TICKET } from '../data';
import type { LinkPlace } from '../models';

// A link to a museum has its ticket's number: `?ticket=1234`. One that opens
// in front of an exhibit has the exhibit's id too: `?ticket=1234&exhibit=fern`.
// One that opens in a gallery has the gallery's name: `?ticket=1234&gallery=night-room`.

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

/** Returns the gallery in a page's address, or undefined if it has none, or one that isn't in the museum. */
export function findGalleryInLink(link: string): Gallery | undefined {
    const name = new URL(link).searchParams.get('gallery');
    return GALLERIES.find((gallery) => toLinkName(gallery) === name);
}

/**
 * Returns the address of the museum that `ticket` shows, on the page at
 * `link`. It opens in front of an exhibit or in a gallery, if it's passed
 * one, and otherwise at the entrance.
 */
export function createMuseumLink(link: string, ticket: number, place?: LinkPlace): string {
    const url = new URL(link);
    url.searchParams.set('ticket', String(ticket));
    url.searchParams.delete('exhibit');
    url.searchParams.delete('gallery');
    if (place !== undefined) {
        if ('artwork' in place) url.searchParams.set('exhibit', place.artwork.id);
        else url.searchParams.set('gallery', toLinkName(place));
    }
    url.hash = '';
    return url.href;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns a gallery's name as a link has it: in small letters, with hyphens. */
function toLinkName({ name }: Gallery): string {
    return name.toLowerCase().replaceAll(' ', '-');
}
