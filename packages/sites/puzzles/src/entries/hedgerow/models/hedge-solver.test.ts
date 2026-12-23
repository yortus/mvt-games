import { describe, expect, it } from 'vitest';
import { countSolutions } from './count-solutions.test-support';
import { createHedgeSolver, type Reasoning } from './hedge-solver';
import { createHedgerowGrid } from './hedgerow-grid';
import { createHedgerowPuzzle, readClues } from './hedgerow-puzzle';

const REASONINGS: readonly Reasoning[] = ['counting', 'corners', 'chains'];

describe('HedgeSolver', () => {
    // The maker keeps a puzzle only if the solver finishes it, and takes clues away for as long as it does. So every
    // puzzle it makes is one the solver finishes with as few clues as it can. A rule that rules out too much would
    // show here as a puzzle with more than one hedge, or a hedge other than the maker's.
    it('finishes only puzzles with one hedge, and finds that hedge', () => {
        const wrong: string[] = [];
        for (const reasoning of REASONINGS) {
            for (let seed = 1; seed <= 15; seed++) {
                const { grid, clues, solution } = createHedgerowPuzzle({ seed, settings: { rows: 4, cols: 5, cover: 0.6, reasoning } });
                const { count, first } = countSolutions(grid, clues, 2);
                if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(`${reasoning} seed ${seed}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it('works out a hedge from every clue, and says when clues have no hedge', () => {
        const grid = createHedgerowGrid({ rows: 3, cols: 3 });
        // A ring round the middle square
        const ring = new Uint8Array(grid.sideCount).fill(2);
        for (let i = 0; i < 4; i++) ring[grid.cellSides[4 * 4 + i]] = 1;
        const solved = createHedgeSolver({ grid, clues: readClues(grid, ring) }).solve();
        expect(solved.isFinished).toBe(true);
        expect(solved.sides.join('')).toBe(ring.join(''));

        const broken = createHedgeSolver({ grid, clues: Int8Array.from([3, 3, 3, 3, 3, 3, 3, 3, 3]) }).solve();
        expect([broken.isFinished, broken.isBroken]).toEqual([false, true]);
    });
});
