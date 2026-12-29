import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSpiralsModel, FEWEST_KINDS, MOST_KINDS } from './spirals-model';

describe('rock, paper, scissors', () => {
    it('never has a winner, however many kinds there are', () => {
        const model = createSpiralsModel({ random: createRandom({ seed: 1 }), columns: 70, rows: 70 });
        for (let kindCount = FEWEST_KINDS; kindCount <= MOST_KINDS; kindCount++) {
            model.kindCount = kindCount;
            for (let i = 0; i < 400; i++) model.update(1000 / model.speed);
            const before = model.kinds.slice();
            model.update(1000 / model.speed);
            expect(new Set(model.kinds).size).toBe(kindCount);
            // And it's still going, all over
            expect(model.kinds.filter((kind, i) => kind !== before[i]).length).toBeGreaterThan(before.length / 20);
        }
    });
});
