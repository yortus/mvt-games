import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { DOT_PAINTS } from '../data';
import { lookAtBay } from './bay';
import { createDotsModel, DOT_COUNT, type DotsModel } from './dots-model';

function createModel(): DotsModel {
    return createDotsModel({ random: createRandom({ seed: 1 }) });
}

describe('the bay in dots', () => {
    it('mixes, from a distance, to the colour that is there', () => {
        const { places, paints } = createModel();
        const seen = [0, 0, 0];
        const wanted = [0, 0, 0];
        const colour = new Float32Array(3);
        // A patch of open sky, which has only gentle changes in it
        for (let i = 0; i < DOT_COUNT; i++) {
            const [x, y] = [places[i * 2], places[i * 2 + 1]];
            if (x < 0.1 || x > 0.6 || y < 0.05 || y > 0.25) continue;
            lookAtBay(x, y, colour);
            for (let each = 0; each < 3; each++) {
                seen[each] += ((DOT_PAINTS[paints[i]] >> (16 - 8 * each)) & 255) / 255;
                wanted[each] += colour[each];
            }
        }
        for (let each = 0; each < 3; each++) expect(Math.abs(seen[each] / wanted[each] - 1)).toBeLessThan(0.1);
    });

    it('is painted one colour at a time', () => {
        const paints = [...createModel().paints];
        expect(paints).toEqual([...paints].sort((a, b) => a - b));
        expect(new Set(paints).size).toBe(DOT_PAINTS.length);
    });

    it('sends the dots home after a touch', () => {
        const model = createModel();
        model.scatter(0.5, 0.5);
        for (let ms = 0; ms < 300; ms += 20) model.update(20);
        expect(model.touches[2]).toBeGreaterThan(0.9);
        for (let ms = 0; ms < 6000; ms += 20) model.update(20);
        expect(model.touches[2]).toBe(0);
    });
});
