import { expect, it } from 'vitest';
import { LAST_TICKET } from '../data';
import { createMuseumLink, findTicketInLink } from './museum-link';

const PAGE = 'https://example.com/museum/';

it('returns to the same museum from a link to it', () => {
    for (const ticket of [1, LAST_TICKET]) expect(findTicketInLink(createMuseumLink(`${PAGE}?ticket=55#top`, ticket))).toBe(ticket);
});

it('ignores a ticket that no machine sells', () => {
    for (const ticket of ['', '0', '-5', '1.5', '1e3', 'abc', String(LAST_TICKET + 1)]) expect(findTicketInLink(`${PAGE}?ticket=${ticket}`)).toBeUndefined();
});
