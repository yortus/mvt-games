import { describe, expect, it } from 'vitest';
import { createWalkthroughModel, type WalkthroughModel } from '../../../shared';
import { PRACTICE_SEED, PRACTICE_SETTINGS } from './model-constants';
import type { HedgerowGrid } from './hedgerow-grid';
import { createHedgerowPuzzle } from './hedgerow-puzzle';
import { HEDGEROW_WALKTHROUGH, type HedgerowTarget } from './hedgerow-walkthrough';
import { createPuzzleModel, type PuzzleModel, type SideMark } from './puzzle-model';
import { CROSS, HEDGE } from './side-states';

// Points on the field are in squares: (0, 0) is its top left post, and (0.5, 0.5) the middle of its top left square.

describe('Hedgerow\'s walkthrough', () => {
    it('shows each step on the practice field, following its solution, and each demo, done, moves it on', () => {
        const puzzle = createPuzzleModel({ puzzle: createHedgerowPuzzle({ seed: PRACTICE_SEED, settings: PRACTICE_SETTINGS }) });
        const walkthrough = createWalkthroughModel({ practice: puzzle, ...HEDGEROW_WALKTHROUGH });
        const { grid, solution } = puzzle.puzzle;
        const sidesMarked = (mark: SideMark): number[] => listSides(grid).filter((side) => puzzle.markAt(side) === mark);

        expect(walkthrough.stepName).toBe('hedge');
        doDemo(puzzle, walkthrough);
        expect(sidesMarked('hedge').length).toBeGreaterThanOrEqual(2);
        expect(sidesMarked('hedge').every((side) => solution[side] === HEDGE)).toBe(true);
        expect(walkthrough.stepName).toBe('cross');
        doDemo(puzzle, walkthrough);
        expect(sidesMarked('cross').length).toBe(1);
        expect(sidesMarked('cross').every((side) => solution[side] === CROSS)).toBe(true);
        expect(walkthrough.stepName).toBe('rub-out');
        const hedged = sidesMarked('hedge').length;
        doDemo(puzzle, walkthrough);
        expect(sidesMarked('hedge').length).toBe(hedged - 1);
        expect(walkthrough.stepName).toBe('undo');
        expect(walkthrough.demo).toEqual([{ kind: 'tap', targets: [{ on: 'undo' }] }]);
        doDemo(puzzle, walkthrough);
        expect(walkthrough.stepName).toBe('done');
        expect(walkthrough.demo).toEqual([]);
    });
});

function listSides(grid: HedgerowGrid): number[] {
    return Array.from({ length: grid.sideCount }, (_, side) => side);
}

/**
 * Does what the demo shows, as the gestures would, and lets the walkthrough
 * move on. A tap at the middle of a side crosses it out, or clears its
 * cross. A drag from post to post hedges, unless the first side it goes
 * along is hedged already: then it rubs out the hedge.
 */
function doDemo(puzzle: PuzzleModel, walkthrough: WalkthroughModel<HedgerowTarget>): void {
    const { grid } = puzzle.puzzle;
    const [touch] = walkthrough.demo;
    const points = touch.targets.flatMap((target) => (target.on === 'board' ? [[target.x, target.y]] : []));
    if (touch.targets[0].on === 'undo') puzzle.undo();
    else if (touch.kind === 'tap') {
        const [x, y] = points[0];
        // The middle of a side: of one across if its x is a half, of one down if its y is
        const side = Number.isInteger(x)
            ? grid.sideAlong(Math.floor(y) * (grid.cols + 1) + x, Math.ceil(y) * (grid.cols + 1) + x)
            : grid.sideAlong(y * (grid.cols + 1) + Math.floor(x), y * (grid.cols + 1) + Math.ceil(x));
        puzzle.mark(side, puzzle.markAt(side) === 'cross' ? 'unknown' : 'cross');
    }
    else {
        const sides: number[] = [];
        for (let i = 0; i + 1 < points.length; i++) {
            const [x, y] = points[i];
            const [nextX, nextY] = points[i + 1];
            sides.push(grid.sideAlong(y * (grid.cols + 1) + x, nextY * (grid.cols + 1) + nextX));
        }
        const mark: SideMark = puzzle.markAt(sides[0]) === 'hedge' ? 'unknown' : 'hedge';
        for (const side of sides) puzzle.mark(side, mark);
    }
    walkthrough.update(16);
}
