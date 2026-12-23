import type { Demo, IntroModelOptions } from '../../../shared';
import type { PuzzleModel } from './puzzle-model';
import type { SeaChart } from './sea-chart';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What the walkthrough's arrow touches: a point on the sea, in squares,
 * across and down from its top left corner, or the Undo button. Each place
 * is a square, so an island is at the middle of its square.
 */
export type ArchipelagoTarget = { readonly on: 'board'; readonly x: number; readonly y: number } | { readonly on: 'undo' };

/** The walkthrough of bridging a sea: its steps, what their demos are found from, and how to tell targets apart. */
export type ArchipelagoWalkthrough = Pick<IntroModelOptions<PuzzleModel, ArchipelagoTarget>, 'steps' | 'findWhenChanged' | 'isSameTarget'>;

/**
 * How to bridge a sea, a step at a time, on a practice sea. Each step asks
 * the player to do one thing, and is done once they have:
 *
 * - `bridge`: build a bridge, with a drag from island to island.
 * - `double`: make it double, with another drag along it.
 * - `clear`: clear a link, with a tap between its islands, which adds a
 *   bridge as a drag does, so a double bridge clears.
 * - `undo`: take back the last thing done.
 * - `done`: nothing more to do.
 *
 * The demos follow the practice sea's solution, so what the arrow builds is
 * right: a double bridge the solution has.
 */
export const ARCHIPELAGO_WALKTHROUGH: ArchipelagoWalkthrough = {
    steps: [
        {
            name: 'bridge',
            text: 'Drag from one island to another to build a bridge between them. This is a practice sea, so try anything.',
            isDone: (puzzle) => puzzle.bridgesBuilt >= 1,
            findDemo: (puzzle) => findDragDemo(puzzle, 0),
        },
        {
            name: 'double',
            text: 'Drag along it again to make it a double bridge. Each number says how many bridges reach its island.',
            isDone: (puzzle) => findLinkWith(puzzle, 2) >= 0,
            findDemo: (puzzle) => findDragDemo(puzzle, 1),
        },
        {
            name: 'clear',
            text: 'Tapping between two islands builds a bridge too. A third bridge clears them, so tap the double bridge.',
            isDone: (puzzle) => puzzle.linksCleared >= 1,
            findDemo: findClearDemo,
        },
        {
            name: 'undo',
            text: 'Tap Undo to take back the last thing you did.',
            isDone: (puzzle) => puzzle.undosDone >= 1,
            findDemo: () => [{ kind: 'tap', targets: [{ on: 'undo' }] }],
        },
        {
            name: 'done',
            text: 'Now join all the islands up, each with its number of bridges. On a big sea, pinch to zoom, and drag the water to look round.',
            isDone: () => false,
            findDemo: () => NO_DEMO,
        },
    ],
    findWhenChanged: [(puzzle) => puzzle.changes],
    isSameTarget: (a, b) => (a.on === 'undo' ? b.on === 'undo' : b.on === 'board' && a.x === b.x && a.y === b.y),
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const NO_DEMO: Demo<ArchipelagoTarget> = [];

/**
 * A drag from island to island along a link that has `count` bridges now.
 * It's one the solution has a double bridge on, if one has `count`.
 * Otherwise it's any the solution has a bridge on, for a player who built
 * their first bridge somewhere else. The links are searched from the middle
 * of the list, so the demo tends to be in plain sight.
 */
function findDragDemo(puzzle: PuzzleModel, count: number): Demo<ArchipelagoTarget> {
    const { chart, solution } = puzzle.puzzle;
    for (let fewest = 2; fewest >= 1; fewest--) {
        for (let i = 0; i < chart.linkCount; i++) {
            const link = (Math.floor(chart.linkCount / 2) + i) % chart.linkCount;
            if (solution[link] < fewest || puzzle.bridgesAt(link) !== count) continue;
            return [{ kind: 'drag', targets: [toIsland(chart, chart.linkIslandA[link]), toIsland(chart, chart.linkIslandB[link])] }];
        }
    }
    return NO_DEMO;
}

/** A tap at the middle of a double bridge. */
function findClearDemo(puzzle: PuzzleModel): Demo<ArchipelagoTarget> {
    const { chart } = puzzle.puzzle;
    const link = findLinkWith(puzzle, 2);
    if (link < 0) return NO_DEMO;
    const a = toIsland(chart, chart.linkIslandA[link]);
    const b = toIsland(chart, chart.linkIslandB[link]);
    if (a.on !== 'board' || b.on !== 'board') return NO_DEMO;
    return [{ kind: 'tap', targets: [{ on: 'board', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }] }];
}

/** The first link with `count` bridges, or -1. */
function findLinkWith(puzzle: PuzzleModel, count: number): number {
    for (let link = 0; link < puzzle.puzzle.chart.linkCount; link++) if (puzzle.bridgesAt(link) === count) return link;
    return -1;
}

function toIsland(chart: SeaChart, island: number): ArchipelagoTarget {
    const place = chart.islandPlaces[island];
    return { on: 'board', x: (place % chart.cols) + 0.5, y: Math.floor(place / chart.cols) + 0.5 };
}
