import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createStairsModel, STEP_COUNT, type StairsModel } from './stairs-model';

describe('the endless stairs', () => {
    it('are climbed one at a time, all the way round and on, or down again', async () => {
        const model = createStairsModel({ random: createRandom({ seed: 1 }) });
        const climbed = await listStairs(model, STEP_COUNT + 1);
        expect(new Set(climbed).size).toBe(STEP_COUNT);
        expect(climbed.slice(1).every((step, i) => step === (climbed[i] + 1) % STEP_COUNT)).toBe(true);
        expect(climbed[STEP_COUNT]).toBe(climbed[0]);

        model.isClimbing = false;
        const [first, second] = await listStairs(model, 2);
        expect(second).toBe((first + STEP_COUNT - 1) % STEP_COUNT);
    });

    it('sends the ball straight to a stair, and on from there', async () => {
        const model = createStairsModel({ random: createRandom({ seed: 1 }) });
        model.hopTo(7);
        expect(await listStairs(model, 2)).toEqual([7, 8]);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Lists the next stairs that the ball lands on. */
async function listStairs(model: StairsModel, count: number): Promise<number[]> {
    const steps: number[] = [];
    while (steps.length < count) {
        const { landingCount } = model;
        await advanceTime(16, model);
        if (model.landingCount > landingCount) steps.push(model.step);
    }
    return steps;
}
