import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMazeModel, MAZE_SHAPES, type MazeModel, type MazePhase } from './maze-model';

describe('the maze', () => {
    it.each(MAZE_SHAPES.map((name, index) => ({ name, index })))('joins every cell to every other in just one way: $name', ({ index }) => {
        const model = createMazeModel({ random: createRandom({ seed: 1 }), columns: 16, rows: 12 });
        model.shapeIndex = index;
        advanceTo(model, 'filling');
        // Each opening is counted from both sides. One fewer than the cells is just enough to join them all, with no way round in a ring
        const openings = [...model.openings].reduce((sum, each) => sum + countBits(each), 0) / 2;
        expect(openings).toBe(16 * 12 - 1);
        model.speed = 3;
        advanceTo(model, 'solved');
        expect(model.openings.every((each) => each > 0)).toBe(true);
    });

    it('marks a way as long as the water ran, from the top left to the cell that was asked for', () => {
        const model = createMazeModel({ random: createRandom({ seed: 1 }), columns: 16, rows: 12 });
        advanceTo(model, 'solved');
        model.findWayTo(4, 7);
        advanceTo(model, 'solved');
        const goal = 7 * 16 + 4;
        expect(model.goal).toBe(goal);
        expect(model.way.filter((each) => each !== 0).length).toBe(model.depths[goal]);
        // Only its two ends have one way on
        expect([...model.way].flatMap((each, cell) => (countBits(each) === 1 ? [cell] : []))).toEqual([0, goal]);
    });

    it('is swept away, and grows another', () => {
        const model = createMazeModel({ random: createRandom({ seed: 1 }), columns: 16, rows: 12 });
        for (const phase of ['filling', 'solved', 'sweeping', 'growing'] as const) advanceTo(model, phase);
        expect(model.depths.every((depth) => depth === 0)).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function advanceTo(model: MazeModel, phase: MazePhase): void {
    for (let i = 0; i < 5000 && model.phase !== phase; i++) model.update(20);
    expect(model.phase).toBe(phase);
}

function countBits(value: number): number {
    return [1, 2, 4, 8].filter((bit) => (value & bit) !== 0).length;
}
