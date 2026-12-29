import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createScopeModel } from './scope-model';

describe('the oscilloscope', () => {
    it('holds its figure still when the notes are in tune, and turns it over when they are not', () => {
        const model = createScopeModel({ random: createRandom({ seed: 1 }) });
        const start = model.slip;
        model.detune = 0;
        model.update(5000);
        expect(model.slip).toBeCloseTo(start);
        model.detune = 0.5;
        model.update(500);
        expect(model.slip).not.toBeCloseTo(start);
    });

    it('keeps its slip within one round, whichever way it is turned', () => {
        const model = createScopeModel({ random: createRandom({ seed: 1 }) });
        model.turnBy(-20);
        expect(model.slip).toBeGreaterThanOrEqual(0);
        model.turnBy(100);
        expect(model.slip).toBeLessThan(2 * Math.PI);
    });
});
