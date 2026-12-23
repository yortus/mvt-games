import { describe, expect, it } from 'vitest';
import { createHedgerowGrid } from './hedgerow-grid';
import { createHedgerowPuzzle, type HedgerowPuzzle } from './hedgerow-puzzle';
import { createPuzzleModel } from './puzzle-model';
import { CROSS, HEDGE } from './side-states';

const puzzle = createHedgerowPuzzle({ seed: 1, settings: { rows: 5, cols: 5, cover: 0.6, reasoning: 'chains' } });
const { grid } = puzzle;

describe('PuzzleModel', () => {
    it('is solved once the hedge marked is the solution\'s, crosses or not, and then takes no more marks', () => {
        const model = createPuzzleModel({ puzzle });
        const hedges = listSides(puzzle, HEDGE);
        for (let i = 0; i < hedges.length; i++) {
            expect(model.isSolved).toBe(false);
            model.mark(hedges[i], 'hedge');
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
        const [first, second] = listSides(puzzle, HEDGE);
        const open = listSides(puzzle, CROSS)[0];
        model.startStroke();
        model.mark(first, 'hedge');
        model.mark(second, 'hedge');
        model.finishStroke();
        model.mark(open, 'cross');
        expect(model.undoCount).toBe(2);
        model.undo();
        expect([model.markAt(first), model.markAt(second), model.markAt(open)]).toEqual(['hedge', 'hedge', 'unknown']);
        model.undo();
        expect([model.markAt(first), model.markAt(second)]).toEqual(['unknown', 'unknown']);
        expect(model.undosDone).toBe(2);
    });

    it('points out a post with three hedges, a dead end, a broken clue, and a loop closed too soon', () => {
        // A 3 by 3 grid, whose hedge rings its middle square
        const small = createHedgerowGrid({ rows: 3, cols: 3 });
        const ring = new Uint8Array(small.sideCount).fill(CROSS);
        for (let i = 0; i < 4; i++) ring[small.cellSides[4 * 4 + i]] = HEDGE;
        const noClues = new Int8Array(9).fill(-1);
        const oneClue = Int8Array.from([-1, -1, -1, -1, 1, -1, -1, -1, -1]);

        // The post at the middle square's top left, and its sides up, right, down and left
        const posts = createPuzzleModel({ puzzle: { grid: small, clues: noClues, solution: ring } });
        const post = 1 * 4 + 1;
        const [up, right, down, left] = Array.from(small.postSides.subarray(post * 4, post * 4 + 4));
        posts.mark(up, 'hedge');
        posts.mark(right, 'hedge');
        posts.mark(down, 'hedge');
        expect(posts.isClashAt(post)).toBe(true);
        posts.mark(up, 'cross');
        posts.mark(left, 'cross');
        expect(posts.isClashAt(post)).toBe(false);
        posts.mark(right, 'cross');
        expect(posts.isClashAt(post)).toBe(true);
        expect(posts.clashesMade).toBe(2);

        const clue = createPuzzleModel({ puzzle: { grid: small, clues: oneClue, solution: ring } });
        clue.mark(small.cellSides[16], 'hedge');
        expect(clue.clueStateAt(4)).toBe('met');
        clue.mark(small.cellSides[17], 'hedge');
        expect(clue.clueStateAt(4)).toBe('broken');

        const loop = createPuzzleModel({ puzzle: { grid: small, clues: noClues, solution: ring } });
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[i], 'hedge');
        expect(loop.isWrongLoopAt(small.cellSides[0])).toBe(true);
        // The solution's own loop is never wrong
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[i], 'unknown');
        for (let i = 0; i < 4; i++) loop.mark(small.cellSides[16 + i], 'hedge');
        expect([loop.isSolved, loop.isWrongLoopAt(small.cellSides[16])]).toEqual([true, false]);
    });

    it('knows a square is inside once marks join it to the ground round the grid, and nothing the marks contradict', () => {
        // A 3 by 3 grid. Its squares are numbered row by row, and each square's sides are above, right, below and left
        const small = createHedgerowGrid({ rows: 3, cols: 3 });
        const noClues = new Int8Array(9).fill(-1);
        // A side of hedge the test never marks, or the puzzle would be solved from the start, and take no marks
        const solution = new Uint8Array(small.sideCount);
        solution[small.cellSides[8 * 4 + 1]] = HEDGE;
        const model = createPuzzleModel({ puzzle: { grid: small, clues: noClues, solution } });
        const insideSquares = (): number[] => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((cell) => model.isInsideAt(cell));

        // Hedge above the top left square puts it inside, and a cross carries that on to the square beside it
        model.mark(small.cellSides[0], 'hedge');
        model.mark(small.sideBetween(0, 1), 'cross');
        expect(insideSquares()).toEqual([0, 1]);
        // Hedge between the top middle square and the one below puts that one outside
        model.mark(small.sideBetween(1, 4), 'hedge');
        expect(insideSquares()).toEqual([0, 1]);
        // A cross above the top middle square says it is outside, which the marks before contradict
        model.mark(small.cellSides[1 * 4], 'cross');
        expect(insideSquares()).toEqual([]);
    });

    it('is restored from its save, and ignores a save of another puzzle', () => {
        const model = createPuzzleModel({ puzzle });
        const [first] = listSides(puzzle, HEDGE);
        model.mark(first, 'hedge');
        const saved = model.save();
        expect(createPuzzleModel({ puzzle, saved }).markAt(first)).toBe('hedge');
        const other = createHedgerowPuzzle({ seed: 2, settings: { rows: 5, cols: 5, cover: 0.6, reasoning: 'chains' } });
        expect(createPuzzleModel({ puzzle: other, saved }).changes).toBe(0);
        expect(createPuzzleModel({ puzzle: other, saved: { puzzle: saved.puzzle, marks: 'oops' } }).markAt(first)).toBe('unknown');
    });
});

function listSides(field: HedgerowPuzzle, state: number): number[] {
    const sides: number[] = [];
    for (let side = 0; side < grid.sideCount; side++) if (field.solution[side] === state) sides.push(side);
    return sides;
}
