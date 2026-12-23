import { describe, expect, it } from 'vitest';
import { createArchipelagoPuzzle } from './archipelago-puzzle';
import { createBridgeSolver, type Reasoning } from './bridge-solver';
import { countSolutions } from './count-solutions.test-support';
import { LEVEL_SETTINGS } from './levels';
import { createSeaChart } from './sea-chart';

const REASONINGS: readonly Reasoning[] = ['counting', 'joined', 'what-if'];

describe('BridgeSolver', () => {
    // The maker keeps a puzzle only if the solver finishes it. A rule that rules out too much would show here as a
    // puzzle with more than one way to bridge it, or a way other than the maker's.
    it('finishes only puzzles with one way to bridge them, and finds that way', () => {
        const wrong: string[] = [];
        for (const reasoning of REASONINGS) {
            for (let seed = 1; seed <= 10; seed++) {
                const settings = { ...LEVEL_SETTINGS.easy, rows: 7, cols: 7, islandShare: 0.3, reasoning };
                const { chart, solution } = createArchipelagoPuzzle({ seed, settings });
                const { count, first } = countSolutions(chart, 2);
                if (count !== 1 || first?.join('') !== solution.join('')) wrong.push(`${reasoning} seed ${seed}`);
            }
        }
        expect(wrong).toEqual([]);
    });

    it('won\'t cut off a group of islands, and says when numbers can\'t be met', () => {
        // 2s above, 1s below. A bridge between the 1s would cut them off, so each 1 joins the 2 above it, and the 2s
        // join each other. The links are the two across, then the two down
        const solved = solve(['2.2', '...', '1.1']);
        expect([solved.isFinished, Array.from(solved.bridges)]).toEqual([true, [1, 0, 1, 1]]);
        // Two 1s alone are a whole sea, so one bridge joins them. Two 3s can't be met
        expect(solve(['1.1']).isFinished).toBe(true);
        const broken = solve(['3.3']);
        expect([broken.isFinished, broken.isBroken]).toEqual([false, true]);
    });

    it('leaves a puzzle unfinished when its numbers fit more than one way', () => {
        // A square of 3s: single and double bridges take turns round it, starting either way
        const loose = solve(['3.3', '...', '3.3']);
        expect([loose.isFinished, loose.isBroken]).toEqual([false, false]);
    });
});

function chartOf(rows: readonly string[]) {
    const places = Int8Array.from(rows.join(''), (char) => (char === '.' ? -1 : Number(char)));
    return createSeaChart({ rows: rows.length, cols: rows[0].length, places });
}

function solve(rows: readonly string[]) {
    return createBridgeSolver({ chart: chartOf(rows) }).solve();
}
