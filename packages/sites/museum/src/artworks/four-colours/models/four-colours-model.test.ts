import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createFourColoursModel, type FourColoursModel } from './four-colours-model';

describe('the map', () => {
    it('is coloured all over with four colours, and no neighbours match', () => {
        const model = createFourColoursModel({ random: createRandom({ seed: 1 }) });
        const problems: string[] = [];
        for (let i = 0; i < 12; i++) {
            finish(model);
            if (model.colours.includes(0)) problems.push(`map ${i} has a blank country`);
            problems.push(...listMatches(model));
            model.drawMap();
        }
        expect(problems).toEqual([]);
    });

    it('still has no neighbours that match after a touch', () => {
        const model = createFourColoursModel({ random: createRandom({ seed: 1 }) });
        finish(model);
        for (let country = 0; country < model.island.countryCount; country += 3) {
            const before = model.colours[country];
            model.changeColour(country);
            for (let ms = 0; ms < 6000; ms += 50) model.update(50);
            expect(model.colours[country]).not.toBe(before);
            expect(listMatches(model)).toEqual([]);
        }
    });

    it('leaves some countries blank with three colours, and only those that no colour fits', () => {
        const model = createFourColoursModel({ random: createRandom({ seed: 1 }) });
        model.colourCount = 3;
        finish(model);
        const blank = [...model.colours].flatMap((colour, country) => (colour === 0 ? [country] : []));
        expect(blank.length).toBeGreaterThan(0);
        for (const country of blank) expect(new Set(model.island.neighbours[country].map((each) => model.colours[each]).filter((colour) => colour > 0)).size).toBe(3);
        expect(listMatches(model)).toEqual([]);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function finish(model: FourColoursModel): void {
    for (let i = 0; i < 2000 && !model.isDone; i++) model.update(1000 / model.speed);
    expect(model.isDone).toBe(true);
}

/** Lists the pairs of neighbours that have the same colour. */
function listMatches({ island, colours }: FourColoursModel): string[] {
    return island.neighbours.flatMap((beside, country) => (
        beside.filter((each) => each > country && colours[each] === colours[country] && colours[country] !== 0).map((each) => `${country} and ${each}`)
    ));
}
