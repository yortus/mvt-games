import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMarblingModel, type MarblingModel, STEP_COUNT } from './marbling-model';

function createModel(): MarblingModel {
    return createMarblingModel({ random: createRandom({ seed: 1 }) });
}

function run(model: MarblingModel, seconds: number): void {
    for (let ms = 0; ms < seconds * 1000; ms += 50) model.update(50);
}

describe('the bath', () => {
    it('makes one step of a straight line, and another when the stylus turns', () => {
        const model = createModel();
        run(model, 30);
        const planned = model.stepCount;
        model.putIn(0.2, 0.2);
        for (let i = 1; i <= 10; i++) model.moveTo(0.2 + 0.02 * i, 0.2);
        expect(model.stepCount).toBe(planned + 1);
        for (let i = 1; i <= 10; i++) model.moveTo(0.4, 0.2 + 0.02 * i);
        expect(model.stepCount).toBe(planned + 2);
    });

    it('lifts the sheet once it can hold no more, and starts again', () => {
        const model = createModel();
        run(model, 30);
        model.putIn(0, 0.5);
        for (let i = 0; i < STEP_COUNT * 2; i++) model.moveTo(0.5 + 0.4 * Math.cos(i * 1.7), 0.5 + 0.4 * Math.sin(i * 1.7));
        expect(model.stepCount).toBe(STEP_COUNT);
        run(model, 3);
        expect(model.strength).toBe(1);
        expect(model.stepCount).toBeLessThan(10);
    });

    it('keeps the same drops when it is combed another way', () => {
        const model = createModel();
        const { places } = model;
        run(model, 30);
        const drops = [...places.slice(0, 30)];
        const { stepCount } = model;
        model.combIndex = 2;
        expect([...places.slice(0, 30)]).toEqual(drops);
        expect(model.stepCount).toBeLessThan(stepCount);
    });
});
