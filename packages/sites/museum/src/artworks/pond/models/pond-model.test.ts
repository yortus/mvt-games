import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPondModel, FISH_COUNT, type PondModel } from './pond-model';

describe('createPondModel', () => {
    it('keeps the fish in the pond, and brings them to a touch', () => {
        const model = createPondModel({ random: createRandom({ seed: 1 }) });
        const strays = new Set<number>();
        for (let i = 0; i < 6000; i++) {
            model.update(33);
            for (let each = 0; each < FISH_COUNT; each++) {
                const [x, y] = [model.fish[each * 3], model.fish[each * 3 + 1]];
                if (!(x > 0 && x < 1 && y > 0 && y < 1)) strays.add(each);
            }
        }
        expect([...strays]).toEqual([]);
        model.touch(0.3, 0.7);
        for (let i = 0; i < 250; i++) model.update(33);
        expect(measureFarthest(model, 0.3, 0.7)).toBeLessThan(0.2);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function measureFarthest({ fish }: PondModel, x: number, y: number): number {
    let farthest = 0;
    for (let each = 0; each < FISH_COUNT; each++) farthest = Math.max(farthest, Math.hypot(fish[each * 3] - x, fish[each * 3 + 1] - y));
    return farthest;
}
