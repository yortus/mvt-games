import { describe, expect, it } from 'vitest';
import { createPaddockGrid } from './paddock-grid';
import { createPaddockPuzzle, type PaddockPuzzle } from './paddock-puzzle';
import { createPuzzleModel } from './puzzle-model';
import { CROSS, FENCE } from './side-states';

const puzzle = createPaddockPuzzle({ seed: 1, settings: { rows: 5, cols: 5, cover: 0.6 } });
const { grid } = puzzle;

describe('PuzzleModel', () => {
    it('is solved once the fence marked is the solution\'s, crosses or not, and then takes no more marks', () => {
        const model = createPuzzleModel({ puzzle });
        const fences = listSides(puzzle, FENCE);
        for (let i = 0; i < fences.length; i++) {
            expect(model.isSolved).toBe(false);
            model.mark(fences[i], 'fence');
        }
        expect(model.isSolved).toBe(true);
        const open = listSides(puzzle, CROSS)[0];
        model.mark(open, 'cross');
        expect(model.markAt(open)).toBe('unknown');
        model.undo();
        expect(model.isSolved).toBe(true);
    });

    it('undoes a whole stroke at once, and a mark made outside a stroke on its own', () => {
        const model = createPuzzleModel({ puzzle });
        const [first, second] = listSides(puzzle, FENCE);
        const open = listSides(puzzle, CROSS)[0];
        model.startStroke();
        model.mark(first, 'fence');
        model.mark(second, 'fence');
        model.finishStroke();
        model.mark(open, 'cross');
        expect(model.undoCount).toBe(2);
        model.undo();
        expect([model.markAt(first), model.markAt(second), model.markAt(open)]).toEqual(['fence', 'fence', 'unknown']);
        model.undo();
        expect([model.markAt(first), model.markAt(second)]).toEqual(['unknown', 'unknown']);
        expect(model.undosDone).toBe(2);
    });

    it('points out a post with three fences, a dead end, a broken clue, and a loop closed too soon', () => {
        // A 3 by 3 grid, whose fence rings its middle square
        const small = createPaddockGrid({ rows: 3, cols: 3 });
        const ring = new Uint8Array(small.sideCount).fill(CROSS);
        for (let i = 0; i < 4; i++) ring[small.cellSides[4 * 4 + i]] = FENCE;
        const noClues = new Int8Array(9).fill(-1);
        const oneClue = Int8Array.from([-1, -1, -1, -1, 1, -1, -1, -1, -1]);

        // The post at the middle square's top left, and its sides up, right, down and left
        const posts = createPuzzleModel({ puzzle: { grid: small, clues: noClues, solution: ring } });
        const post = 1 * 4 + 1;
        const [up, right, down, left] = Array.from(small.postSides.subarray(post * 4, post * 4 + 4));
        posts.mark(up, 'fence');
        posts.mark(right, 'fence');
        posts.mark(down, 'fence');
        expect(posts.isClashAt(post)).toBe(true);
        posts.mark(up, 'cross');
        posts.mark(left, 'cross');
        expect(posts.isClashAt(post)).toBe(false);
        posts.mark(right, 'cross');
        expect(posts.isClashAt(post)).toBe(true);
        expect(posts.clashesMade).toBe(2);

        const clue = createPuzzleModel({ puzzle: { grid: small, clues: oneClue, solution: ring } });
        clue.mark(small.cellSides[16], 'fence');
        expect(clue.clueStateAt(4)).toBe('met');
        clue.mark(small.cellSides[17], 'fence');
        expect(clue.clueStateAt(4)).toBe('broken');

        const loop = createPuzzleModel({ puzzle: { grid: small, clues: noClues, solution: ring } });
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[i], 'fence');
        expect(loop.isWrongLoopAt(small.cellSides[0])).toBe(true);
        // The solution's own loop is never wrong
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[i], 'unknown');
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[16 + i], 'fence');
        expect([loop.isSolved, loop.isWrongLoopAt(small.cellSides[16])]).toEqual([true, false]);
    });

    it('is restored from its save, and ignores a save of another puzzle', () => {
        const model = createPuzzleModel({ puzzle });
        const [first] = listSides(puzzle, FENCE);
        model.mark(first, 'fence');
        const saved = model.save();
        expect(createPuzzleModel({ puzzle, saved }).markAt(first)).toBe('fence');
        const other = createPaddockPuzzle({ seed: 2, settings: { rows: 5, cols: 5, cover: 0.6 } });
        expect(createPuzzleModel({ puzzle: other, saved }).changes).toBe(0);
        expect(createPuzzleModel({ puzzle: other, saved: { puzzle: saved.puzzle, marks: 'oops' } }).markAt(first)).toBe('unknown');
    });
});

function listSides(paddock: PaddockPuzzle, state: number): number[] {
    const sides: number[] = [];
    for (let side = 0; side < grid.sideCount; side++) if (paddock.solution[side] === state) sides.push(side);
    return sides;
}
