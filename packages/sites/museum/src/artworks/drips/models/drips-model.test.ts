import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createDripsModel, type DripsModel, LINE_COUNT } from './drips-model';

function createModel(): DripsModel {
    return createDripsModel({ random: createRandom({ seed: 1 }), width: 1.4 });
}

/** Pours one straight line at a speed, and returns how wide it is by its end. */
function measureLine(speed: number): number {
    const model = createModel();
    model.takeCan(0, 0.5);
    const { lineCount } = model;
    for (let ms = 16; ms < 1000; ms += 16) {
        model.moveCan(speed * ms / 1000, 0.5);
        model.update(16);
    }
    const lines = [...model.widths.slice(lineCount, model.lineCount)].filter((_, i) => model.starts[(lineCount + i) * 2] !== model.ends[(lineCount + i) * 2]);
    return lines[lines.length - 1];
}

describe('the can', () => {
    it('pours a thinner line when it hurries', () => {
        expect(measureLine(1.2)).toBeLessThan(0.7 * measureLine(0.2));
    });

    it('waits in its own swing while the visitor holds it', () => {
        const model = createModel();
        const planned = model.lineCount;
        model.takeCan(0.5, 0.5);
        for (let i = 0; i < 300; i++) model.update(16);
        expect(model.lineCount).toBe(planned);
        model.releaseCan();
        for (let i = 0; i < 60; i++) model.update(16);
        expect(model.lineCount).toBeGreaterThan(planned);
    });

    it('never pours more than the canvas holds', () => {
        const model = createModel();
        let most = 0;
        // Until the next canvas, which comes after the last paint has run out
        while (model.canvasCount === 1) {
            most = Math.max(most, model.lineCount);
            model.update(50);
        }
        expect(most).toBeLessThan(0.9 * LINE_COUNT);
    });
});
