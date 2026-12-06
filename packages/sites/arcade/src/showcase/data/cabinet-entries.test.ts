import { expect, it } from 'vitest';
import { CATALOGUE, IN_DEVELOPMENT } from '../../entries';
import { CABINET_ENTRIES } from './cabinet-entries';
import { CABINETS_PER_WALL } from './constants';

// A game added to the catalogue but not to the hall would be missing from it, with nothing to say so.
// A game still being built is listed only in dev builds, and gets its cabinet when it's ready
it('gives every finished game in the catalogue a cabinet, and fits them all along the hall\'s two walls', () => {
    const finished = CATALOGUE.filter((entry) => !IN_DEVELOPMENT.includes(entry));
    expect(CABINET_ENTRIES.map((entry) => entry.id).sort()).toEqual(finished.map((entry) => entry.id).sort());
    expect(CABINET_ENTRIES.length).toBeLessThanOrEqual(2 * CABINETS_PER_WALL);
});
