import { describe, expect, it } from 'vitest';
import { createArchipelagoPuzzle } from './archipelago-puzzle';
import type { Reasoning } from './bridge-solver';
import { countSolutions } from './count-solutions.test-support';
import { LEVEL_SETTINGS } from './levels';

const REASONINGS: readonly Reasoning[] = ['counting', 'joined', 'what-if'];

// The same check as bridge-solver.test.ts, on more puzzles, and bigger ones, too slow to run on every save.
describe('BridgeSolver, on 200 small puzzles for each way of reasoning', { timeout: 120_000 }, () => {
    it('finishes only puzzles with one way to bridge them, and finds that way', () => {
        const wrong: string[] = [];
        for (const reasoning of REASONINGS) {
            for (const [rows, cols] of [[7, 7], [7, 8]]) {
                for (let seed = 1; seed <= 100; seed++) {
                    const settings = { ...LEVEL_SETTINGS.easy, rows, cols, islandShare: 0.3, reasoning };
                    const { chart, solution } = createArchipelagoPuzzle({ seed, settings });
                    const { count, first } = countSolutions(chart, 2);
                    if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(`${reasoning} ${rows}x${cols} seed ${seed}`);
                }
            }
        }
        expect(wrong).toEqual([]);
    });
});
