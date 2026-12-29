import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createInkWashModel } from './ink-wash-model';

describe('the scroll', () => {
    it('runs on after it is pulled, and then slows down', () => {
        const model = createInkWashModel({ random: createRandom({ seed: 1 }) });
        const measureMove = (): number => {
            const from = model.place;
            for (let i = 0; i < 10; i++) model.update(16);
            return model.place - from;
        };
        const usual = measureMove();
        model.isHeld = true;
        for (let i = 0; i < 20; i++) {
            model.pull(0.02);
            model.update(16);
        }
        model.isHeld = false;
        expect(measureMove()).toBeGreaterThan(usual * 5);
        for (let i = 0; i < 600; i++) model.update(16);
        expect(measureMove()).toBeCloseTo(usual, 3);
    });

    it('stays where it is while it is held still', () => {
        const model = createInkWashModel({ random: createRandom({ seed: 1 }) });
        model.isHeld = true;
        const { place } = model;
        for (let i = 0; i < 100; i++) model.update(16);
        expect(model.place).toBe(place);
    });
});
