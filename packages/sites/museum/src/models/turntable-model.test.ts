import { describe, expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createTurntableModel, QUARTER_TURN_MS, REST_MS, type TurntableModel } from './turntable-model';

describe('a turntable', () => {
    it('goes from one side to the next by itself, and spends most of the time close to them', async () => {
        const model = createTurntableModel();
        await advanceTime(QUARTER_TURN_MS, model);
        expect(model.turn).toBeCloseTo(Math.PI / 2, 1);

        await advanceTime(QUARTER_TURN_MS / 4, model);
        expect(model.turn - Math.PI / 2).toBeLessThan(Math.PI / 16);
    });

    it('goes just as far as it is turned by hand, either way, and waits before it goes on by itself', async () => {
        const model = createTurntableModel();
        turnByHand(model, 1);
        expect(model.turn).toBeCloseTo(1);
        turnByHand(model, -1.5);
        expect(model.turn).toBeCloseTo(2 * Math.PI - 0.5);

        await advanceTime(REST_MS, model);
        expect(model.turn).toBeCloseTo(2 * Math.PI - 0.5);
        await advanceTime(500, model);
        expect(model.turn).toBeGreaterThan(2 * Math.PI - 0.5);
    });

    it('stays still for as long as the visitor holds it, and turns by hand only while they do', async () => {
        const model = createTurntableModel();
        model.turnBy(1);
        expect(model.turn).toBe(0);
        model.isHeld = true;
        await advanceTime(2 * REST_MS, model);
        expect(model.turn).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function turnByHand(model: TurntableModel, radians: number): void {
    model.isHeld = true;
    model.turnBy(radians);
    model.isHeld = false;
}
