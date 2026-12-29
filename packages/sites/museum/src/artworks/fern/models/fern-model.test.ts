import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createFernModel, FERN_HEIGHT } from './fern-model';

describe('a leaf that the visitor holds', () => {
    it.each([
        { where: 'low on the right', x: 2.2, y: 3.6 },
        { where: 'higher on the left', x: -1.6, y: 4.6 },
        { where: 'the top of the fern', x: 2.4, y: 9.4 },
    ])('stays at their hand as they move it: $where', ({ x, y }) => {
        const model = createFernModel({ random: createRandom({ seed: 1 }), ageMs: 60_000 });
        model.update(500);
        model.holdLeafNear(x, y);
        const fromX = model.heldX;
        const fromY = model.heldY;
        for (let step = 1; step <= 10; step++) {
            model.moveLeafTo(x - step * 0.05, y - step * 0.04);
            model.update(16);
            expect(model.heldX).toBeCloseTo(fromX - step * 0.05, 1);
            expect(model.heldY).toBeCloseTo(fromY - step * 0.04, 1);
        }
    });

    it('never makes the fern grow without end', () => {
        const model = createFernModel({ random: createRandom({ seed: 1 }), ageMs: 60_000 });
        for (const [x, y] of [[0, 10], [2.5, 3], [-2.5, 3]]) {
            for (const [toX, toY] of [[30, 30], [-30, 5], [0, 0.1], [4, -20]]) {
                model.holdLeafNear(x, y);
                model.moveLeafTo(toX, toY);
                model.releaseLeaf();
                model.update(16);
            }
        }
        expect(Math.max(...model.dots.map(Math.abs))).toBeLessThan(FERN_HEIGHT * 5);
    });
});
