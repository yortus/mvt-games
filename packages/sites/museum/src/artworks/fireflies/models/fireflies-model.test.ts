import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { listCrowdedFlashes } from '../../testing';
import { createFirefliesModel, type FirefliesModel } from './fireflies-model';

const STEP_MS = 25;

/** Runs the model for a while, and returns how brightly it shone at each step, and the best that they kept time. */
function run(model: FirefliesModel, seconds: number): { brightnesses: number[]; best: number } {
    const brightnesses: number[] = [];
    let best = 0;
    for (let ms = 0; ms < seconds * 1000; ms += STEP_MS) {
        model.update(STEP_MS);
        brightnesses.push(model.brightness);
        best = Math.max(best, model.togetherness);
    }
    return { brightnesses, best };
}

describe('the fireflies', () => {
    it.each([1, 2, 3])('fall into step within two minutes, on ticket %d, and never flash too often', (seed) => {
        const { brightnesses, best } = run(createFirefliesModel({ random: createRandom({ seed }) }), 120);
        expect(best).toBeGreaterThan(0.93);
        expect(listCrowdedFlashes(brightnesses, STEP_MS)).toEqual([]);
    });

    it('stay out of step when none of them watches', () => {
        const model = createFirefliesModel({ random: createRandom({ seed: 1 }) });
        model.attention = 0;
        expect(run(model, 60).best).toBeLessThan(0.5);
    });
});
