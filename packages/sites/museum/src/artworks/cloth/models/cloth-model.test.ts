import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { type ClothModel, createClothModel } from './cloth-model';

describe('the cloth', () => {
    it('weaves each thread by what the rule says about the three above it', () => {
        const model = createClothModel({ random: createRandom({ seed: 1 }), columns: 20, rows: 12 });
        for (const rule of [30, 110, 184]) {
            model.rule = rule;
            const above = findNewestRow(model);
            weaveRow(model);
            expect(findNewestRow(model)).toEqual(above.map((thread, i) => (
                (rule >> (above[(i + 19) % 20] * 4 + thread * 2 + above[(i + 1) % 20])) & 1
            )));
        }
    });

    it('tangles a few threads once the cloth has been plain for a while', () => {
        const model = createClothModel({ random: createRandom({ seed: 1 }), columns: 20, rows: 12 });
        model.rule = 0;
        let colouredRows = 0;
        for (let i = 0; i < 60; i++) {
            weaveRow(model);
            if (findNewestRow(model).includes(1)) colouredRows++;
        }
        expect(colouredRows).toBeGreaterThan(1);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function weaveRow(model: ClothModel): void {
    const rowCount = Math.floor(model.wovenRows);
    while (Math.floor(model.wovenRows) === rowCount) model.update(10);
}

function findNewestRow({ threads, columns, rows, wovenRows }: ClothModel): number[] {
    const row = (Math.floor(wovenRows) - 1) % rows;
    return [...threads.subarray(row * columns, (row + 1) * columns)];
}
