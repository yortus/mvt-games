import { describe, expect, it } from 'vitest';
import { createWalkthroughModel, type WalkthroughModel } from '../../../shared';
import { PRACTICE_SEED, PRACTICE_SETTINGS } from './model-constants';
import type { PaddockGrid } from './paddock-grid';
import { createPaddockPuzzle } from './paddock-puzzle';
import { PADDOCK_WALKTHROUGH, type PaddockTarget } from './paddock-walkthrough';
import { createPuzzleModel, type PuzzleModel, type SideMark } from './puzzle-model';
import { CROSS, FENCE } from './side-states';

// Points on the paddock are in squares: (0, 0) is its top left post, and (0.5, 0.5) the middle of its top left square.

describe('Paddock\'s walkthrough', () => {
    it('shows each step on the practice paddock, following its solution, and each demo, done, moves it on', () => {
        const puzzle = createPuzzleModel({ puzzle: createPaddockPuzzle({ seed: PRACTICE_SEED, settings: PRACTICE_SETTINGS }) });
        const walkthrough = createWalkthroughModel({ practice: puzzle, ...PADDOCK_WALKTHROUGH });
        const { grid, solution } = puzzle.puzzle;
        const sidesMarked = (mark: SideMark): number[] => listSides(grid).filter((side) => puzzle.markAt(side) === mark);

        expect(walkthrough.stepName).toBe('fence');
        doDemo(puzzle, walkthrough);
        expect(sidesMarked('fence').length).toBeGreaterThanOrEqual(2);
        expect(sidesMarked('fence').every((side) => solution[side] === FENCE)).toBe(true);
        expect(walkthrough.stepName).toBe('cross');
        doDemo(puzzle, walkthrough);
        expect(sidesMarked('cross').length).toBe(1);
        expect(sidesMarked('cross').every((side) => solution[side] === CROSS)).toBe(true);
        expect(walkthrough.stepName).toBe('rub-out');
        doDemo(puzzle, walkthrough);
        expect(walkthrough.stepName).toBe('undo');
        expect(walkthrough.demo).toEqual([{ kind: 'tap', targets: [{ on: 'undo' }] }]);
        doDemo(puzzle, walkthrough);
        expect(walkthrough.stepName).toBe('done');
        expect(walkthrough.demo).toEqual([]);
    });
});

function listSides(grid: PaddockGrid): number[] {
    return Array.from({ length: grid.sideCount }, (_, side) => side);
}

/**
 * Does what the demo shows, as the gestures would, and lets the walkthrough
 * move on. A drag from post to post fences, and one from square to square
 * crosses out, unless the first side it goes over has that mark already:
 * then it rubs that kind of mark out.
 */
function doDemo(puzzle: PuzzleModel, walkthrough: WalkthroughModel<PaddockTarget>): void {
    const { grid } = puzzle.puzzle;
    const [touch] = walkthrough.demo;
    if (touch.targets[0].on === 'undo') puzzle.undo();
    else {
        const points = touch.targets.flatMap((target) => (target.on === 'board' ? [[target.x, target.y]] : []));
        const isAlongLines = Number.isInteger(points[0][0]);
        const drawing: SideMark = isAlongLines ? 'fence' : 'cross';
        const sides: number[] = [];
        for (let i = 0; i + 1 < points.length; i++) {
            const [x, y] = points[i];
            const [nextX, nextY] = points[i + 1];
            if (isAlongLines) sides.push(grid.sideAlong(y * (grid.cols + 1) + x, nextY * (grid.cols + 1) + nextX));
            else sides.push(grid.sideBetween(Math.floor(y) * grid.cols + Math.floor(x), Math.floor(nextY) * grid.cols + Math.floor(nextX)));
        }
        const isRubbingOut = puzzle.markAt(sides[0]) === drawing;
        for (const side of sides) {
            if (!isRubbingOut) puzzle.mark(side, drawing);
            else if (puzzle.markAt(side) === drawing) puzzle.mark(side, 'unknown');
        }
    }
    walkthrough.update(16);
}
