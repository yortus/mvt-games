import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createPendulumRowModel, LIFT_MS, ROUND_MS, START_ANGLE, SWINGS_PER_ROUND } from './pendulum-row-model';

describe('the row of pendulums', () => {
    it('is together at the start of a round and at its end, and each one sounds once a swing', async () => {
        const model = createPendulumRowModel();
        await advanceTime(ROUND_MS / 4.3, model);
        expect(Math.max(...model.angles) - Math.min(...model.angles)).toBeGreaterThan(START_ANGLE);

        const rest = createPendulumRowModel();
        for (let i = 0; i < ROUND_MS / 20; i++) rest.update(20);
        expect(Math.min(...rest.angles)).toBeCloseTo(START_ANGLE, 3);
        expect(rest.noteCounts).toEqual(SWINGS_PER_ROUND);
    });

    it('brings them all back up when the visitor starts them again, and makes no sound as it does', async () => {
        const model = createPendulumRowModel();
        await advanceTime(9000, model);
        const before = [...model.noteCounts];
        model.startAgain();
        for (let i = 0; i < LIFT_MS / 20; i++) model.update(20);
        expect(Math.min(...model.angles)).toBeCloseTo(START_ANGLE, 5);
        expect(model.noteCounts).toEqual(before);
    });
});
