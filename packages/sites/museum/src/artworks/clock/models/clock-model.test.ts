import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createClockModel, LONGEST_PENDULUM, RELEASE_ANGLE, TOOTH_COUNT } from './clock-model';

describe('the clock', () => {
    it('sends its wheel round once a minute with the long pendulum', async () => {
        const clock = createClockModel();
        await advanceTime(60_000, clock);
        expect(clock.length).toBe(LONGEST_PENDULUM);
        expect(clock.wheelAngle / (2 * Math.PI)).toBeCloseTo(1, 1);
    });

    it('stops for as long as the pendulum is held, and goes on from a wide enough swing', async () => {
        const clock = createClockModel();
        clock.holdAt(0);
        await advanceTime(100, clock);
        const { beatCount } = clock;
        await advanceTime(5000, clock);
        expect(clock.beatCount).toBe(beatCount);
        clock.holdAt(2 * RELEASE_ANGLE);
        await advanceTime(100, clock);
        clock.letGo();
        await advanceTime(20_000, clock);
        expect(clock.beatCount).toBeGreaterThan(beatCount + 17);
    });

    it('stays stopped when the pendulum is let go hanging straight down, until it is pushed', async () => {
        const clock = createClockModel();
        clock.holdAt(0);
        await advanceTime(1000, clock);
        clock.letGo();
        const { beatCount } = clock;
        await advanceTime(20_000, clock);
        expect(clock.beatCount).toBe(beatCount);
        clock.push();
        await advanceTime(10_000, clock);
        expect(clock.beatCount).toBeGreaterThan(beatCount + 7);
    });

    it('never lets the wheel back past a tooth that has gone by', async () => {
        const clock = createClockModel();
        await advanceTime(3000, clock);
        const { wheelAngle } = clock;
        for (const angle of [0.2, -0.2, 0.2, -0.2]) {
            clock.holdAt(angle);
            await advanceTime(200, clock);
        }
        expect(clock.wheelAngle).toBeGreaterThan(wheelAngle + Math.PI / TOOTH_COUNT);
    });
});
