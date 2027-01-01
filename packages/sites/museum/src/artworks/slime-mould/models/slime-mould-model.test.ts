import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSlimeMouldModel, MAX_CRUMBS, type SlimeMouldModel } from './slime-mould-model';

describe('createSlimeMouldModel', () => {
    it('finds a crumb that falls beside it', () => {
        const model = createSlimeMouldModel({ random: createRandom({ seed: 1 }) });
        for (let i = 0; i < 300; i++) model.update(30);
        const [x, y] = findGroundBesideIt(model);
        model.dropCrumb(x, y);
        for (let i = 0; i < 300; i++) model.update(30);
        expect(measureThickness(model, x, y)).toBeGreaterThan(0.3);
    });

    it('keeps the newest crumbs when there are too many', () => {
        const model = createSlimeMouldModel({ random: createRandom({ seed: 1 }) });
        for (let i = 0; i < MAX_CRUMBS + 2; i++) model.dropCrumb(0.5, 0.1 + i * 0.05);
        const ys = Array.from({ length: MAX_CRUMBS }, (_, i) => model.crumbs[i * 3 + 1]).sort((a, b) => a - b);
        expect(ys[0]).toBeCloseTo(0.2);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A place with no mould, but with some a little way off. */
function findGroundBesideIt(model: SlimeMouldModel): [x: number, y: number] {
    for (let y = 0.2; y < 0.8; y += 0.02) {
        for (let x = 0.2; x < 0.8; x += 0.02) {
            if (measureThickness(model, x, y) < 0.01 && measureThickness(model, x + 0.05, y) > 0.3) return [x, y];
        }
    }
    throw new Error('The mould is everywhere, or nowhere');
}

/** The thickest that the mould is within a few cells of a place. */
function measureThickness({ thickness, cellsAcross }: SlimeMouldModel, x: number, y: number): number {
    let most = 0;
    for (let row = Math.floor(y * cellsAcross) - 3; row <= y * cellsAcross + 3; row++) {
        for (let column = Math.floor(x * cellsAcross) - 3; column <= x * cellsAcross + 3; column++) most = Math.max(most, thickness[row * cellsAcross + column]);
    }
    return most;
}
