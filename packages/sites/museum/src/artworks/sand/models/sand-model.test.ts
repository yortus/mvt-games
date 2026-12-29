import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSandModel, SAND_COLOURS, type SandModel, WOOD } from './sand-model';

describe('the sand', () => {
    it('loses no grain as it runs through and is turned over', () => {
        const model = createSandModel({ random: createRandom({ seed: 1 }), columns: 60, rows: 70 });
        const start = countColours(model);
        for (let turn = 0; turn < 2; turn++) {
            advance(model, 5000);
            model.turnOver();
            advance(model, 2000);
        }
        expect(countColours(model)).toEqual(start);
    });

    it('runs right through, but for what lies on a ledge, and then turns itself over', () => {
        const model = createSandModel({ random: createRandom({ seed: 1 }), columns: 140, rows: 160 });
        model.dryness = 1;
        for (let i = 0; i < 4000 && model.turned === 0; i++) model.update(14);
        expect(model.turned).toBeGreaterThan(0);
        const isSand = (square: number): boolean => square !== 0 && square !== WOOD;
        const top = model.squares.subarray(0, model.squares.length / 2);
        expect(top.filter(isSand).length).toBeLessThan(model.squares.filter(isSand).length * 0.03);
    });

    it('stops pouring before the frame is too full to run', () => {
        const model = createSandModel({ random: createRandom({ seed: 1 }), columns: 60, rows: 70 });
        for (let i = 0; i < 3000; i++) {
            model.pour(30, 10);
            model.update(14);
        }
        const [empty] = countColours(model);
        expect(empty).toBeGreaterThan(model.squares.length * 0.4);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function advance(model: SandModel, ms: number): void {
    for (let i = 0; i < ms / 20; i++) model.update(20);
}

/** Counts the empty squares, and then the grains of each colour. */
function countColours({ squares }: SandModel): number[] {
    return Array.from({ length: SAND_COLOURS + 1 }, (_, colour) => squares.filter((square) => square === colour).length);
}
