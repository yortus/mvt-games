import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createJellyfishModel, JELLYFISH_COUNT } from './jellyfish-model';

describe('createJellyfishModel', () => {
    it.each([0.3, 1, 2.2])('keeps every jellyfish in sight at a pulse of %d', (pulse) => {
        const model = createJellyfishModel({ random: createRandom({ seed: 1 }), waterWidth: 1.333 });
        model.pulse = pulse;
        const lost = new Set<number>();
        for (let i = 0; i < 3600; i++) {
            model.update(33);
            for (let each = 0; each < JELLYFISH_COUNT; each++) {
                const [x, y] = [model.bells[each * 3], model.bells[each * 3 + 1]];
                if (!(x > 0 && x < 1.333 && y > 0 && y < 1)) lost.add(each);
            }
        }
        expect([...lost]).toEqual([]);
    });

    it('comes to a light', () => {
        const model = createJellyfishModel({ random: createRandom({ seed: 1 }), waterWidth: 1.333 });
        const measure = (): number => {
            let sum = 0;
            for (let each = 0; each < JELLYFISH_COUNT; each++) sum += Math.hypot(model.bells[each * 3] - 0.2, model.bells[each * 3 + 1] - 0.8);
            return sum / JELLYFISH_COUNT;
        };
        const before = measure();
        for (let i = 0; i < 400; i++) {
            if (i % 60 === 0) model.callTo(0.2, 0.8);
            model.update(33);
        }
        expect(measure()).toBeLessThan(before * 0.7);
    });
});
