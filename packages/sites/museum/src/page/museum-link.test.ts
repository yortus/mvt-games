import { expect, it } from 'vitest';
import { EXHIBITS, GALLERIES, HUNG_ARTWORKS, LAST_TICKET } from '../data';
import { createMuseumLink, findExhibitInLink, findGalleryInLink, findTicketInLink } from './museum-link';

const PAGE = 'https://example.com/museum/';

it('returns to the same museum from a link to it', () => {
    for (const ticket of [1, LAST_TICKET]) expect(findTicketInLink(createMuseumLink(`${PAGE}?ticket=55#top`, ticket))).toBe(ticket);
});

it('ignores a ticket that no machine sells', () => {
    for (const ticket of ['', '0', '-5', '1.5', '1e3', 'abc', String(LAST_TICKET + 1)]) expect(findTicketInLink(`${PAGE}?ticket=${ticket}`)).toBeUndefined();
});

it('opens in front of the exhibit that a link is for, and at the entrance from any other link', () => {
    const wrong = EXHIBITS.filter((hung) => findExhibitInLink(createMuseumLink(PAGE, 1, hung)) !== hung).map(({ artwork }) => artwork.id);
    expect(wrong).toEqual([]);
    const link = createMuseumLink(PAGE, 1, EXHIBITS[0]);
    expect(findExhibitInLink(createMuseumLink(link, 2))).toBeUndefined();
    const fittings = HUNG_ARTWORKS.filter((hung) => !EXHIBITS.includes(hung)).map(({ artwork }) => artwork.id);
    for (const id of ['', 'no-such-exhibit', ...fittings]) expect(findExhibitInLink(`${PAGE}?exhibit=${id}`)).toBeUndefined();
});

it('opens in the gallery that a link is for, and not at the exhibit that the page was opened at', () => {
    const page = createMuseumLink(PAGE, 1, EXHIBITS[0]);
    for (const gallery of GALLERIES) {
        const link = createMuseumLink(page, 1, gallery);
        expect(findGalleryInLink(link)).toBe(gallery);
        expect(findExhibitInLink(link)).toBeUndefined();
    }
});
