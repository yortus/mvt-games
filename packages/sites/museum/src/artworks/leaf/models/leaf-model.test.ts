import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createLeafModel, type LeafModel } from './leaf-model';
import { LEAF_SHAPES } from './leaf-shapes';

describe('createLeafModel', () => {
    it.each(LEAF_SHAPES.map(({ tree }, index) => ({ tree, index })))('grows veins all through a $tree leaf, and never past its edge', ({ index }) => {
        const model = createLeafModel({ random: createRandom({ seed: 1 }) });
        model.shapeIndex = index;
        growUntilAutumn(model);
        const { halfWidthAt } = LEAF_SHAPES[index];
        const outside: string[] = [];
        for (let i = 0; i < model.veinCount; i++) {
            const [x, y] = [model.ends[i * 2], model.ends[i * 2 + 1]];
            // The stalk isn't in the leaf
            if (y > 0.02 && Math.abs(x) > halfWidthAt(y)) outside.push(`${x}, ${y}`);
        }
        expect(outside).toEqual([]);
        const dry: string[] = [];
        for (let y = 0.05; y < 0.95; y += 0.03) {
            for (let x = -0.4; x < 0.4; x += 0.03) {
                if (Math.abs(x) < halfWidthAt(y) - 0.02 && findNearestVein(model, x, y) > 0.045) dry.push(`${x.toFixed(2)}, ${y.toFixed(2)}`);
            }
        }
        expect(dry).toEqual([]);
        // Everything past the stalk drinks through it
        expect(model.flows[0]).toBe(model.veinCount);
    });

    it('turns in autumn once it has grown, and then grows another leaf', () => {
        const model = createLeafModel({ random: createRandom({ seed: 1 }) });
        growUntilAutumn(model);
        const { leafNumber } = model;
        for (let i = 0; i < 1500 && model.leafNumber === leafNumber; i++) model.update(100);
        expect(model.leafNumber).toBe(leafNumber + 1);
        expect(model.autumn).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function growUntilAutumn(model: LeafModel): void {
    for (let i = 0; i < 6000 && model.autumn === 0; i++) model.update(42);
    expect(model.autumn).toBeGreaterThan(0);
}

function findNearestVein(model: LeafModel, x: number, y: number): number {
    let nearest = Infinity;
    for (let i = 0; i < model.veinCount; i++) nearest = Math.min(nearest, Math.hypot(model.ends[i * 2] - x, model.ends[i * 2 + 1] - y));
    return nearest;
}
