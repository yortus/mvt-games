import { describe, expect, it } from 'vitest';
import { createWalkthroughModel, type WalkthroughModel } from '../../../shared';
import { createArchipelagoPuzzle } from './archipelago-puzzle';
import { ARCHIPELAGO_WALKTHROUGH, type ArchipelagoTarget } from './archipelago-walkthrough';
import { PRACTICE_SEED, PRACTICE_SETTINGS } from './model-constants';
import { createPuzzleModel, type PuzzleModel } from './puzzle-model';

// Points on the sea are in squares: (0.5, 0.5) is the middle of its top left place.

describe('Archipelago\'s walkthrough', () => {
    it('shows each step on the practice sea, following its solution, and each demo, done, moves it on', () => {
        const puzzle = createPuzzleModel({ puzzle: createArchipelagoPuzzle({ seed: PRACTICE_SEED, settings: PRACTICE_SETTINGS }) });
        const walkthrough = createWalkthroughModel({ practice: puzzle, ...ARCHIPELAGO_WALKTHROUGH });
        const { chart, solution } = puzzle.puzzle;
        const linksWith = (count: number): number[] => Array.from({ length: chart.linkCount }, (_, link) => link).filter((link) => puzzle.bridgesAt(link) === count);

        expect(walkthrough.stepName).toBe('bridge');
        doDemo(puzzle, walkthrough);
        expect(linksWith(1).map((link) => solution[link])).toEqual([2]);
        expect(walkthrough.stepName).toBe('double');
        doDemo(puzzle, walkthrough);
        expect(linksWith(2).map((link) => solution[link])).toEqual([2]);
        expect(walkthrough.stepName).toBe('clear');
        doDemo(puzzle, walkthrough);
        expect(linksWith(0).length).toBe(chart.linkCount);
        expect(walkthrough.stepName).toBe('undo');
        expect(walkthrough.demo).toEqual([{ kind: 'tap', targets: [{ on: 'undo' }] }]);
        doDemo(puzzle, walkthrough);
        expect(walkthrough.stepName).toBe('done');
        expect(walkthrough.demo).toEqual([]);
    });
});

/**
 * Does what the demo shows, as the gestures would, and lets the walkthrough
 * move on. A drag from island to island, or a tap between them, adds a
 * bridge to their link, and a third clears it.
 */
function doDemo(puzzle: PuzzleModel, walkthrough: WalkthroughModel<ArchipelagoTarget>): void {
    const { chart } = puzzle.puzzle;
    const [touch] = walkthrough.demo;
    const points = touch.targets.flatMap((target) => (target.on === 'board' ? [[target.x, target.y]] : []));
    if (touch.targets[0].on === 'undo') {
        puzzle.undo();
        walkthrough.update(16);
        return;
    }
    // The link whose middle is the tap, or whose islands the drag joins
    const [x, y] = touch.kind === 'tap' ? points[0] : [(points[0][0] + points[1][0]) / 2, (points[0][1] + points[1][1]) / 2];
    for (let link = 0; link < chart.linkCount; link++) {
        const a = chart.islandPlaces[chart.linkIslandA[link]];
        const b = chart.islandPlaces[chart.linkIslandB[link]];
        const middleX = ((a % chart.cols) + (b % chart.cols)) / 2 + 0.5;
        const middleY = (Math.floor(a / chart.cols) + Math.floor(b / chart.cols)) / 2 + 0.5;
        if (middleX === x && middleY === y) puzzle.setBridges(link, (puzzle.bridgesAt(link) + 1) % 3);
    }
    walkthrough.update(16);
}
