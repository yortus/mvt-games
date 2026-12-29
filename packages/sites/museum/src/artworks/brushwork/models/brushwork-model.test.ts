import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { type BrushworkModel, createBrushworkModel, VISITOR_STROKE_COUNT } from './brushwork-model';

function createModel(): BrushworkModel {
    return createBrushworkModel({ random: createRandom({ seed: 1 }) });
}

describe('the painting of a current', () => {
    it('keeps the same strokes when its palette changes', () => {
        const model = createModel();
        const starts = [...model.strokes.starts];
        const colours = [...model.strokes.colours];
        model.paletteIndex = model.paletteIndex === 0 ? 1 : 0;
        expect([...model.strokes.starts]).toEqual(starts);
        expect([...model.strokes.colours]).not.toEqual(colours);
    });

    it('keeps the visitor\'s latest strokes, however many they paint, until the next canvas', () => {
        const model = createModel();
        const last = VISITOR_STROKE_COUNT * 2;
        for (let i = 0; i <= last; i++) model.paint(i, 0, i, 1);
        expect(model.visitorCount).toBeLessThanOrEqual(VISITOR_STROKE_COUNT);
        expect(model.visitorStrokes.ends[(model.visitorCount - 1) * 2]).toBeCloseTo(last);
        model.startNew();
        for (let ms = 0; ms < 2000; ms += 50) model.update(50);
        expect(model.visitorCount).toBe(0);
    });
});
