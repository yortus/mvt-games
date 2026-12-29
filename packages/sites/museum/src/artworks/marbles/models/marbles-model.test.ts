import { describe, expect, it } from 'vitest';
import { createMarblesModel } from './marbles-model';

describe('the marbles', () => {
    it('counts every marble, and starts from 0 again after 255', () => {
        const model = createMarblesModel({ total: 250 });
        model.dropsPerSecond = 0;
        const totals: number[] = [];
        for (let i = 0; i < 8; i++) {
            model.drop();
            for (let ms = 0; ms < 4000; ms += 20) model.update(20);
            totals.push(model.total);
        }
        expect(totals).toEqual([251, 252, 253, 254, 255, 0, 1, 2]);
        expect(model.marbles).toEqual([]);
    });

    it('counts just as well when the marbles follow close behind one another', () => {
        const model = createMarblesModel({ total: 0 });
        model.dropsPerSecond = 0;
        for (let i = 0; i < 100; i++) {
            model.drop();
            model.update(80);
            model.update(80);
        }
        for (let ms = 0; ms < 4000; ms += 20) model.update(20);
        expect(model.total).toBe(100);
    });
});
