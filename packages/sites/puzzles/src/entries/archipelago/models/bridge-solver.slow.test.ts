import { describe, expect, it } from 'vitest';
import { createArchipelagoPuzzle } from './archipelago-puzzle';
import { countSolutions } from './count-solutions.test-support';

// The same check as bridge-solver.test.ts, on more puzzles, and bigger ones, too slow to run on every save.
describe('BridgeSolver, on 300 small puzzles', { timeout: 120_000 }, () => {
    it('finishes only puzzles with one way to bridge them, and finds that way', () => {
        const wrong: string[] = [];
        for (const [rows, cols] of [[5, 5], [6, 6], [6, 7]]) {
            for (let seed = 1; seed <= 100; seed++) {
                const { chart, solution } = createArchipelagoPuzzle({ seed, settings: { rows, cols, islandShare: 0.3 } });
                const { count, first } = countSolutions(chart, 2);
                if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(`${rows}x${cols} seed ${seed}`);
            }
        }
        expect(wrong).toEqual([]);
    });
});
