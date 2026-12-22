import type { Demo, IntroModelOptions } from '../../../shared';
import type { HedgerowGrid } from './hedgerow-grid';
import type { PuzzleModel } from './puzzle-model';
import { CROSS, HEDGE } from './side-states';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What the walkthrough's arrow touches: a point on the field, in squares,
 * across and down from its top left post, such as a post or the middle of a
 * square, or the Undo button.
 */
export type HedgerowTarget = { readonly on: 'board'; readonly x: number; readonly y: number } | { readonly on: 'undo' };

/** The walkthrough of hedging a field: its steps, what their demos are found from, and how to tell targets apart. */
export type HedgerowWalkthrough = Pick<IntroModelOptions<PuzzleModel, HedgerowTarget>, 'steps' | 'findWhenChanged' | 'isSameTarget'>;

/**
 * How to hedge a field, a step at a time, on a practice field. Each
 * step asks the player to do one thing, and is done once they have:
 *
 * - `hedge`: build two sides of hedge or more, with a drag from a post.
 * - `cross`: cross a side out, with a tap between two posts.
 * - `rub-out`: rub hedge out, with a drag along it again.
 * - `undo`: take back the last thing done.
 * - `done`: nothing more to do.
 *
 * The demos follow the practice field's solution, so what the arrow draws
 * is right: hedge the solution has, and a side it leaves open.
 */
export const HEDGEROW_WALKTHROUGH: HedgerowWalkthrough = {
    steps: [
        {
            name: 'hedge',
            text: 'Drag from post to post, along the lines, to plant the hedge. This is a practice field, so try anything.',
            isDone: (puzzle) => puzzle.hedgesMarked >= 2,
            findDemo: findHedgeDemo,
        },
        {
            name: 'cross',
            text: 'Tap between two posts to cross that side out, where the hedge can\'t go. Tap again to clear it.',
            isDone: (puzzle) => puzzle.crossesMarked >= 1,
            findDemo: findCrossDemo,
        },
        {
            name: 'rub-out',
            text: 'Drag along the hedge again to clear it.',
            isDone: (puzzle) => puzzle.marksCleared >= 1,
            findDemo: findRubOutDemo,
        },
        {
            name: 'undo',
            text: 'Tap Undo to take back the last thing you did.',
            isDone: (puzzle) => puzzle.undosDone >= 1,
            findDemo: () => [{ kind: 'tap', targets: [{ on: 'undo' }] }],
        },
        {
            name: 'done',
            text: 'Now plant one loop round the field. On a big field, pinch to zoom, and drag from a square\'s middle to look round.',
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

const NO_DEMO: Demo<HedgerowTarget> = [];

/** How many sides of hedge the demo builds. */
const HEDGE_DEMO_SIDES = 2;

/**
 * A drag along the solution's hedge, from post to post, a few sides long,
 * from the first side the player hasn't hedged, counting from the middle of
 * the field, so the demo is in plain sight.
 */
function findHedgeDemo(puzzle: PuzzleModel): Demo<HedgerowTarget> {
    const { grid, solution } = puzzle.puzzle;
    for (let i = 0; i < grid.sideCount; i++) {
        const side = (Math.floor(grid.sideCount / 2) + i) % grid.sideCount;
        if (solution[side] !== HEDGE || puzzle.markAt(side) === 'hedge') continue;
        const targets = [toPost(grid, grid.sidePostA[side])];
        let previous = grid.sidePostA[side];
        let post = grid.sidePostB[side];
        targets.push(toPost(grid, post));
        for (let step = 1; step < HEDGE_DEMO_SIDES; step++) {
            const next = findNextPost(grid, solution, post, previous);
            targets.push(toPost(grid, next));
            previous = post;
            post = next;
        }
        return [{ kind: 'drag', targets }];
    }
    return NO_DEMO;
}

/** The post after `post` along the solution's hedge, away from `previous`. The hedge is a loop, so there always is one. */
function findNextPost(grid: HedgerowGrid, solution: Readonly<Uint8Array>, post: number, previous: number): number {
    for (let i = 0; i < 4; i++) {
        const side = grid.postSides[post * 4 + i];
        if (side < 0 || solution[side] !== HEDGE) continue;
        const other = grid.sidePostA[side] === post ? grid.sidePostB[side] : grid.sidePostA[side];
        if (other !== previous) return other;
    }
    return previous;
}

/** A tap at the middle of a side that the solution leaves open and the player hasn't crossed, from the middle of the field out. */
function findCrossDemo(puzzle: PuzzleModel): Demo<HedgerowTarget> {
    const { grid, solution } = puzzle.puzzle;
    for (let i = 0; i < grid.sideCount; i++) {
        const side = (Math.floor(grid.sideCount / 2) + i) % grid.sideCount;
        if (solution[side] !== CROSS || puzzle.markAt(side) !== 'unknown') continue;
        const post = grid.sidePostA[side];
        const x = (post % (grid.cols + 1)) + (grid.isAcross(side) ? 0.5 : 0);
        const y = Math.floor(post / (grid.cols + 1)) + (grid.isAcross(side) ? 0 : 0.5);
        return [{ kind: 'tap', targets: [{ on: 'board', x, y }] }];
    }
    return NO_DEMO;
}

/** A drag along a hedge marked, from post to post. */
function findRubOutDemo(puzzle: PuzzleModel): Demo<HedgerowTarget> {
    const { grid } = puzzle.puzzle;
    for (let side = 0; side < grid.sideCount; side++) {
        if (puzzle.markAt(side) !== 'hedge') continue;
        return [{ kind: 'drag', targets: [toPost(grid, grid.sidePostA[side]), toPost(grid, grid.sidePostB[side])] }];
    }
    return NO_DEMO;
}

function toPost(grid: HedgerowGrid, post: number): HedgerowTarget {
    return { on: 'board', x: post % (grid.cols + 1), y: Math.floor(post / (grid.cols + 1)) };
}
