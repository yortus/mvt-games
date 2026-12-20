import type { Demo, DemoTouch, IntroModelOptions } from '../../../shared';
import type { PaddockGrid } from './paddock-grid';
import type { PuzzleModel } from './puzzle-model';
import { CROSS, FENCE } from './side-states';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * What the walkthrough's arrow touches: a point on the paddock, in squares,
 * across and down from its top left post, such as a post or the middle of a
 * square, or the Undo button.
 */
export type PaddockTarget = { readonly on: 'board'; readonly x: number; readonly y: number } | { readonly on: 'undo' };

/** The walkthrough of fencing a paddock: its steps, what their demos are found from, and how to tell targets apart. */
export type PaddockWalkthrough = Pick<IntroModelOptions<PuzzleModel, PaddockTarget>, 'steps' | 'findWhenChanged' | 'isSameTarget'>;

/**
 * How to fence a paddock, a step at a time, on a practice paddock. Each
 * step asks the player to do one thing, and is done once they have:
 *
 * - `fence`: build two sides of fence or more, with a drag from a post.
 * - `cross`: cross a side out, with a drag from the middle of a square.
 * - `rub-out`: rub a mark out, with a drag over it again.
 * - `undo`: take back the last thing done.
 * - `done`: nothing more to do.
 *
 * The demos follow the practice paddock's solution, so what the arrow draws
 * is right: fence the solution has, and a side it leaves open.
 */
export const PADDOCK_WALKTHROUGH: PaddockWalkthrough = {
    steps: [
        {
            name: 'fence',
            text: 'Drag from post to post, along the lines, to build the fence. This is a practice paddock, so try anything.',
            isDone: (puzzle) => puzzle.fencesMarked >= 2,
            findDemo: findFenceDemo,
        },
        {
            name: 'cross',
            text: 'Drag across a side, from the middle of a square to the next, to cross it out where the fence can\'t go.',
            isDone: (puzzle) => puzzle.crossesMarked >= 1,
            findDemo: findCrossDemo,
        },
        {
            name: 'rub-out',
            text: 'Drag over a fence, or a cross, again to rub it out. A tap on a side changes it too.',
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
            text: 'Now fence the paddock in one loop. On a big paddock, pinch or scroll to zoom, and drag with two fingers to look round.',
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

const NO_DEMO: Demo<PaddockTarget> = [];

/** How many sides of fence the demo builds. */
const FENCE_DEMO_SIDES = 2;

/**
 * A drag along the solution's fence, from post to post, a few sides long,
 * from the first side the player hasn't fenced, counting from the middle of
 * the paddock, so the demo is in plain sight.
 */
function findFenceDemo(puzzle: PuzzleModel): Demo<PaddockTarget> {
    const { grid, solution } = puzzle.puzzle;
    for (let i = 0; i < grid.sideCount; i++) {
        const side = (Math.floor(grid.sideCount / 2) + i) % grid.sideCount;
        if (solution[side] !== FENCE || puzzle.markAt(side) === 'fence') continue;
        const targets = [toPost(grid, grid.sidePostA[side])];
        let previous = grid.sidePostA[side];
        let post = grid.sidePostB[side];
        targets.push(toPost(grid, post));
        for (let step = 1; step < FENCE_DEMO_SIDES; step++) {
            const next = findNextPost(grid, solution, post, previous);
            targets.push(toPost(grid, next));
            previous = post;
            post = next;
        }
        return [{ kind: 'drag', targets }];
    }
    return NO_DEMO;
}

/** The post after `post` along the solution's fence, away from `previous`. The fence is a loop, so there always is one. */
function findNextPost(grid: PaddockGrid, solution: Readonly<Uint8Array>, post: number, previous: number): number {
    for (let i = 0; i < 4; i++) {
        const side = grid.postSides[post * 4 + i];
        if (side < 0 || solution[side] !== FENCE) continue;
        const other = grid.sidePostA[side] === post ? grid.sidePostB[side] : grid.sidePostA[side];
        if (other !== previous) return other;
    }
    return previous;
}

/** A drag across a side between two squares that the solution leaves open and the player hasn't crossed, from one square's middle to the other's. */
function findCrossDemo(puzzle: PuzzleModel): Demo<PaddockTarget> {
    const { grid, solution } = puzzle.puzzle;
    for (let i = 0; i < grid.sideCount; i++) {
        const side = (Math.floor(grid.sideCount / 2) + i) % grid.sideCount;
        if (solution[side] !== CROSS || puzzle.markAt(side) !== 'unknown') continue;
        const a = grid.sideCellA[side];
        const b = grid.sideCellB[side];
        if (a < 0 || b < 0) continue;
        return [dragOver(toCellMiddle(grid, a), toCellMiddle(grid, b))];
    }
    return NO_DEMO;
}

/** A drag along a fence marked, from post to post, or failing one, across a cross marked between two squares. */
function findRubOutDemo(puzzle: PuzzleModel): Demo<PaddockTarget> {
    const { grid } = puzzle.puzzle;
    let cross = -1;
    for (let side = 0; side < grid.sideCount; side++) {
        const mark = puzzle.markAt(side);
        if (mark === 'fence') return [dragOver(toPost(grid, grid.sidePostA[side]), toPost(grid, grid.sidePostB[side]))];
        if (mark === 'cross' && cross < 0 && grid.sideCellA[side] >= 0 && grid.sideCellB[side] >= 0) cross = side;
    }
    if (cross < 0) return NO_DEMO;
    return [dragOver(toCellMiddle(grid, grid.sideCellA[cross]), toCellMiddle(grid, grid.sideCellB[cross]))];
}

function dragOver(from: PaddockTarget, to: PaddockTarget): DemoTouch<PaddockTarget> {
    return { kind: 'drag', targets: [from, to] };
}

function toCellMiddle(grid: PaddockGrid, cell: number): PaddockTarget {
    return { on: 'board', x: (cell % grid.cols) + 0.5, y: Math.floor(cell / grid.cols) + 0.5 };
}

function toPost(grid: PaddockGrid, post: number): PaddockTarget {
    return { on: 'board', x: post % (grid.cols + 1), y: Math.floor(post / (grid.cols + 1)) };
}
