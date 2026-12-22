import { describe, expect, it } from 'vitest';
import { countSolutions } from './count-solutions.test-support';
import { createHedgerowPuzzle } from './hedgerow-puzzle';

// The same check as hedge-solver.test.ts, on more puzzles, and bigger ones, too slow to run on every save.
describe('HedgeSolver, on 300 small puzzles', { timeout: 120_000 }, () => {
    it('finishes only puzzles with one hedge, and finds that hedge', () => {
        const wrong: string[] = [];
        for (const [rows, cols] of [[4, 4], [5, 5], [5, 6]]) {
            for (let seed = 1; seed <= 100; seed++) {
                const { grid, clues, solution } = createHedgerowPuzzle({ seed, settings: { rows, cols, cover: 0.6 } });
                const { count, first } = countSolutions(grid, clues, 2);
                if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(`${rows}x${cols} seed ${seed}`);
            }
        }
        expect(wrong).toEqual([]);
    });
});
