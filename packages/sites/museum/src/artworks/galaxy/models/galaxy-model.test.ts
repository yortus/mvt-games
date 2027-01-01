import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createGalaxyModel, type GalaxyArmKind } from './galaxy-model';

/** Runs the galaxy for five minutes, and returns the oldest that it grew. */
function findOldest(armKind: GalaxyArmKind): number {
    const model = createGalaxyModel({ random: createRandom({ seed: 1 }) });
    model.armKind = armKind;
    let oldest = 0;
    for (let i = 0; i < 6000; i++) {
        model.update(50);
        oldest = Math.max(oldest, model.age);
    }
    return oldest;
}

describe('the galaxy', () => {
    it('starts again once arms of stars have wound up, and lets waves go on', () => {
        expect(findOldest('stars')).toBeLessThan(80);
        expect(findOldest('waves')).toBeCloseTo(300);
    });
});
