import { describe, expect, it } from 'vitest';
import { type AntModel, createAntModel } from './ant-model';

describe('the ant', () => {
    it('builds a road in the end, which goes two squares on along both ways every 104 steps', () => {
        const model = createAntModel({ columns: 160, rows: 160 });
        const stops = [11_000, 11_104, 11_208].map((stepCount) => {
            walkTo(model, stepCount);
            return [model.column, model.row];
        });
        for (const [from, to] of [[stops[0], stops[1]], [stops[1], stops[2]]]) {
            expect([Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])]).toEqual([2, 2]);
        }
    });

    it('starts again on a clean floor, after a rest, once it reaches the edge', () => {
        const model = createAntModel({ columns: 14, rows: 14 });
        model.speed = 3;
        let mostSteps = 0;
        for (let i = 0; i < 2000 && model.stepCount >= mostSteps; i++) {
            mostSteps = model.stepCount;
            model.update(50);
        }
        expect(mostSteps).toBeGreaterThan(0);
        expect(model.stepCount).toBe(0);
        expect(model.colours.every((colour) => colour === 0)).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Walks the ant one step at a time, however fast it is by now. */
function walkTo(model: AntModel, stepCount: number): void {
    while (model.stepCount < stepCount) model.update(0.4);
}
