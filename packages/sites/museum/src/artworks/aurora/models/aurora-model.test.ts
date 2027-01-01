import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createAuroraModel } from './aurora-model';

describe('the aurora', () => {
    it('grows stronger in a flare, and dies down again', () => {
        const model = createAuroraModel({ random: createRandom({ seed: 1 }) });
        const settle = (seconds: number): number => {
            for (let i = 0; i < seconds * 30; i++) model.update(1000 / 30);
            return model.strength;
        };
        const quiet = settle(10);
        model.startFlare();
        const stormy = settle(3);
        expect(stormy).toBeGreaterThan(quiet + 0.2);
        // Its slow breathing never stops, so it's back to about where it was
        expect(settle(40)).toBeLessThan(stormy - 0.1);
    });
});
