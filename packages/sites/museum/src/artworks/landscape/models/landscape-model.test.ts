import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createLandscapeModel, type LandscapeModel, STROKE_COUNT } from './landscape-model';

function createModel(): LandscapeModel {
    return createLandscapeModel({ random: createRandom({ seed: 1 }) });
}

describe('the landscape', () => {
    it('is painted from the largest brush to the smallest, down to the last stroke', () => {
        const model = createModel();
        const { widths } = model.strokes;
        const findMean = (from: number, to: number): number => widths.slice(from, to).reduce((sum, width) => sum + width, 0) / (to - from);
        for (let ms = 0; ms < 60_000; ms += 100) model.update(100);
        expect(model.shownCount).toBeCloseTo(STROKE_COUNT);
        expect(findMean(0, 200)).toBeGreaterThan(4 * findMean(STROKE_COUNT - 200, STROKE_COUNT));
    });

    it('stays the same valley when the season changes', () => {
        const model = createModel();
        // The first brush doesn't choose its places, so they are the valley's and not the season's
        const places = [...model.strokes.widths.slice(0, 200)];
        const colours = [...model.strokes.colours];
        model.seasonIndex = 3;
        expect([...model.strokes.widths.slice(0, 200)]).toEqual(places);
        expect([...model.strokes.colours]).not.toEqual(colours);
    });
});
