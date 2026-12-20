import { createRandom, type Random } from '@mvtjs/game-kit/random';
import { drawRandomLoop } from './draw-random-loop';
import { createFenceSolver, type FenceSolver } from './fence-solver';
import type { LevelSettings } from './levels';
import { createPaddockGrid, type PaddockGrid } from './paddock-grid';
import type { PuzzleDescription } from './puzzle-save';
import { FENCE } from './side-states';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A paddock to fence: its grid, the clues in its squares, and its one solution. */
export interface PaddockPuzzle {
    readonly grid: PaddockGrid;
    /** Each square's clue, from 0 to 3, or -1 for a square without one. */
    readonly clues: Readonly<Int8Array>;
    /** Each side of the solution, as `FENCE` or `CROSS`. */
    readonly solution: Readonly<Uint8Array>;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface PaddockPuzzleOptions {
    /** Any whole number. The same seed always makes the same puzzle. */
    readonly seed: number;
    /** The puzzle's size, and how much of it the paddock covers. */
    readonly settings: LevelSettings;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a puzzle from `seed`. It draws a random fence, and writes in every
 * square how many of its sides the fence runs along. The solver must work
 * out the fence from all those clues, or the maker draws another.
 *
 * Then it takes clues away. It visits the squares in a random order, and
 * takes a square's clue away if the solver can still work out the fence
 * without it. So the puzzle has one solution, and you can always find it
 * without a guess, but there is far less to work from.
 */
export function createPaddockPuzzle(options: PaddockPuzzleOptions): PaddockPuzzle {
    const { rows, cols, cover } = options.settings;
    const grid = createPaddockGrid({ rows, cols });
    const random = createRandom({ seed: options.seed });
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
        const solution = drawRandomLoop({ grid, random, cover });
        const clues = readClues(grid, solution);
        const solver = createFenceSolver({ grid, clues });
        if (!solver.solve().isFinished) continue;
        takeCluesAway(clues, solution, solver, random);
        return { grid, clues, solution };
    }
    throw new Error(`No ${rows} by ${cols} paddock that the rules finish turned up in ${MOST_ATTEMPTS} attempts`);
}

/**
 * Returns the puzzle that `description` gives, its solution worked out by
 * the solver, or undefined if the solver can't finish it. A puzzle started
 * already is made this way from its save, which is far quicker than making
 * it from its seed.
 */
export function readPaddockPuzzle(description: PuzzleDescription): PaddockPuzzle | undefined {
    const grid = createPaddockGrid({ rows: description.rows, cols: description.cols });
    const result = createFenceSolver({ grid, clues: description.clues }).solve();
    return result.isFinished ? { grid, clues: description.clues, solution: result.sides } : undefined;
}

/** Returns each square's clue: how many of its sides `fence` runs along. */
export function readClues(grid: PaddockGrid, fence: Readonly<Uint8Array>): Int8Array {
    const clues = new Int8Array(grid.cellCount);
    for (let cell = 0; cell < grid.cellCount; cell++) {
        for (let i = 0; i < 4; i++) if (fence[grid.cellSides[cell * 4 + i]] === FENCE) clues[cell]++;
    }
    return clues;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many fences to draw before giving up. Every level stays far below it. */
const MOST_ATTEMPTS = 100;

/**
 * How far round a clue taken away the quick check looks, in squares. Further
 * makes each check slower, and nearer makes it say yes more often when the
 * whole puzzle can't be solved, so it saves fewer solves. 3 is about the
 * quickest. Either way, every clue taken away is checked by a whole solve.
 */
const NEAR_REACH = 3;

/**
 * Takes away each clue, in a random order, that `solver` can do without.
 * `solver` reads `clues` as they change. It checks the squares near the clue
 * first, which is quick, and solves the whole puzzle only if they're
 * settled.
 */
function takeCluesAway(clues: Int8Array, solution: Readonly<Uint8Array>, solver: FenceSolver, random: Random): void {
    const order = Array.from({ length: clues.length }, (_, cell) => cell);
    for (let i = order.length - 1; i > 0; i--) {
        const j = random.nextIndex(i + 1);
        [order[i], order[j]] = [order[j], order[i]];
    }
    for (let i = 0; i < order.length; i++) {
        const cell = order[i];
        const clue = clues[cell];
        clues[cell] = -1;
        if (!solver.solveNear(cell, NEAR_REACH, solution) || !solver.solve().isFinished) clues[cell] = clue;
    }
}
