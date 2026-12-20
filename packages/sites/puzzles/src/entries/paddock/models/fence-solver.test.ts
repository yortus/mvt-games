import { describe, expect, it } from 'vitest';
import { countSolutions } from './count-solutions.test-support';
import { createFenceSolver } from './fence-solver';
import { createPaddockGrid } from './paddock-grid';
import { createPaddockPuzzle, readClues } from './paddock-puzzle';

describe('FenceSolver', () => {
    // The maker keeps a puzzle only if the solver finishes it, and takes clues away for as long as it does. So every
    // puzzle it makes is one the solver finishes with as few clues as it can. A rule that rules out too much would
    // show here as a puzzle with more than one fence, or a fence other than the maker's.
    it('finishes only puzzles with one fence, and finds that fence', () => {
        const wrong: number[] = [];
        for (let seed = 1; seed <= 40; seed++) {
            const { grid, clues, solution } = createPaddockPuzzle({ seed, settings: { rows: 4, cols: 5, cover: 0.6 } });
            const { count, first } = countSolutions(grid, clues, 2);
            if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(seed);
        }
        expect(wrong).toEqual([]);
    });

    it('works out a fence from every clue, and says when clues have no fence', () => {
        const grid = createPaddockGrid({ rows: 3, cols: 3 });
        // A ring round the middle square
        const ring = new Uint8Array(grid.sideCount).fill(2);
        for (let i = 0; i < 4; i++) ring[grid.cellSides[4 * 4 + i]] = 1;
        const solved = createFenceSolver({ grid, clues: readClues(grid, ring) }).solve();
        expect(solved.isFinished).toBe(true);
        expect(solved.sides.join('')).toBe(ring.join(''));

        const broken = createFenceSolver({ grid, clues: Int8Array.from([3, 3, 3, 3, 3, 3, 3, 3, 3]) }).solve();
        expect([broken.isFinished, broken.isBroken]).toEqual([false, true]);
    });
});
