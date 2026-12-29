import { describe, expect, it } from 'vitest';
import { createSameGreyModel } from './same-grey-model';

describe('a tile that the visitor moves', () => {
    it('stays where it is while it is held, and goes back once it has been left for a while', () => {
        const model = createSameGreyModel();
        model.lift(1);
        model.moveBy(0.3, 0.2);
        model.update(60_000);
        expect([...model.offsets]).toEqual([0, 0, expect.closeTo(0.3), expect.closeTo(0.2)]);

        model.release();
        model.update(1000);
        expect(model.offsets[2]).toBeCloseTo(0.3);
        model.update(60_000);
        expect(model.offsets[2]).toBeCloseTo(0);
    });
});
