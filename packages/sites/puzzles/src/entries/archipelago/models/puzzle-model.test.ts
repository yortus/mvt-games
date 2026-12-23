import { describe, expect, it } from 'vitest';
import { type ArchipelagoPuzzle, createArchipelagoPuzzle } from './archipelago-puzzle';
import { LEVEL_SETTINGS } from './levels';
import { createPuzzleModel } from './puzzle-model';
import { createSeaChart } from './sea-chart';

const puzzle = createArchipelagoPuzzle({ seed: 1, settings: { ...LEVEL_SETTINGS.easy, rows: 6, cols: 6, islandShare: 0.3 } });

describe('PuzzleModel', () => {
    it('is solved once every link has the solution\'s bridges, and then takes no more', () => {
        const model = createPuzzleModel({ puzzle });
        const bridged = listLinks(puzzle, (count) => count > 0);
        for (let i = 0; i < bridged.length; i++) {
            expect(model.isSolved).toBe(false);
            model.setBridges(bridged[i], puzzle.solution[bridged[i]]);
        }
        expect(model.isSolved).toBe(true);
        const open = listLinks(puzzle, (count) => count === 0)[0];
        model.setBridges(open, 1);
        expect(model.bridgesAt(open)).toBe(0);
        model.undo();
        expect(model.isSolved).toBe(true);
    });

    it('undoes a whole stroke at once, and a change made outside a stroke on its own', () => {
        const model = createPuzzleModel({ puzzle });
        const [first, second, third] = listLinks(puzzle, () => true);
        model.startStroke();
        model.setBridges(first, 1);
        model.setBridges(second, 2);
        model.finishStroke();
        model.setBridges(third, 1);
        expect(model.undoCount).toBe(2);
        model.undo();
        expect([model.bridgesAt(first), model.bridgesAt(second), model.bridgesAt(third)]).toEqual([1, 2, 0]);
        model.undo();
        expect([model.bridgesAt(first), model.bridgesAt(second)]).toEqual([0, 0]);
        expect(model.undosDone).toBe(2);
    });

    it('points out an island with too many bridges, bridges that cross, and a group cut off', () => {
        // A plus: 2s above and below, 1s left and right. The 1s' link across crosses the 2s' link down, in the
        // middle. The islands are numbered row by row, and the links across first
        const chart = createSeaChart({ rows: 5, cols: 5, places: readPlaces(['..2..', '.....', '1...1', '.....', '..2..']) });
        // These numbers have no solution, so any will do that the test never reaches, or the puzzle would be solved
        const model = createPuzzleModel({ puzzle: { chart, solution: Int8Array.of(2, 2) } });
        const [across, down] = [0, 1];
        const left = 1;

        // The 1s joined: each has its bridge, so the two are full, and cut off from the 2s
        model.setBridges(across, 1);
        expect([model.islandStateAt(left), model.isCutOffAt(across)]).toEqual(['met', true]);
        model.setBridges(down, 1);
        expect([model.isCrossingAt(across), model.isCrossingAt(down)]).toEqual([true, true]);
        model.setBridges(across, 2);
        expect([model.islandStateAt(left), model.isCutOffAt(across)]).toEqual(['broken', false]);
        expect(model.clashesMade).toBe(3);
    });

    it('is restored from its save, and ignores a save of another puzzle', () => {
        const model = createPuzzleModel({ puzzle });
        const [first] = listLinks(puzzle, () => true);
        model.setBridges(first, 2);
        const saved = model.save();
        expect(createPuzzleModel({ puzzle, saved }).bridgesAt(first)).toBe(2);
        const other = createArchipelagoPuzzle({ seed: 2, settings: { ...LEVEL_SETTINGS.easy, rows: 6, cols: 6, islandShare: 0.3 } });
        expect(createPuzzleModel({ puzzle: other, saved }).changes).toBe(0);
        expect(createPuzzleModel({ puzzle, saved: { puzzle: saved.puzzle, bridges: 'oops' } }).bridgesAt(first)).toBe(0);
    });
});

function listLinks(sea: ArchipelagoPuzzle, isWanted: (count: number) => boolean): number[] {
    const links: number[] = [];
    for (let link = 0; link < sea.chart.linkCount; link++) if (isWanted(sea.solution[link])) links.push(link);
    return links;
}

function readPlaces(rows: readonly string[]): Int8Array {
    return Int8Array.from(rows.join(''), (char) => (char === '.' ? -1 : Number(char)));
}
