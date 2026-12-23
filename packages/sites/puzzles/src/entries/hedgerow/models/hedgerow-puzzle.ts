import { createRandom, type Random } from '@mvtjs/game-kit/random';
import { drawRandomLoop } from './draw-random-loop';
import { createHedgeSolver, type HedgeSolver } from './hedge-solver';
import type { LevelSettings } from './levels';
import { createHedgerowGrid, type HedgerowGrid } from './hedgerow-grid';
import type { PuzzleDescription } from './puzzle-save';
import { HEDGE } from './side-states';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A field to hedge: its grid, the clues in its squares, and its one solution. */
export interface HedgerowPuzzle {
    readonly grid: HedgerowGrid;
    /** Each square's clue, from 0 to 3, or -1 for a square without one. */
    readonly clues: Readonly<Int8Array>;
    /** Each side of the solution, as `HEDGE` or `CROSS`. */
    readonly solution: Readonly<Uint8Array>;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface HedgerowPuzzleOptions {
    /** Any whole number. The same seed always makes the same puzzle. */
    readonly seed: number;
    /** The puzzle's size, how much of it the field covers, and how far the reasoning goes that it needs. */
    readonly settings: LevelSettings;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a puzzle from `seed`. It draws a random hedge, and writes in every
 * square how many of its sides the hedge runs along. The solver must work
 * out the hedge from all those clues, or the maker draws another.
 *
 * Then it takes clues away. It visits the squares in a random order, and
 * takes a square's clue away if the solver can still work out the hedge
 * without it. So the puzzle has one solution, and you can always find it
 * without a guess, but there is far less to work from.
 */
export function createHedgerowPuzzle(options: HedgerowPuzzleOptions): HedgerowPuzzle {
    const { rows, cols, cover, reasoning } = options.settings;
    const grid = createHedgerowGrid({ rows, cols });
    const random = createRandom({ seed: options.seed });
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
        const solution = drawRandomLoop({ grid, random, cover });
        const clues = readClues(grid, solution);
        const solver = createHedgeSolver({ grid, clues, reasoning });
        if (!solver.solve().isFinished) continue;
        takeCluesAway(clues, solution, solver, random);
        return { grid, clues, solution };
    }
    throw new Error(`No ${rows} by ${cols} field that the rules finish turned up in ${MOST_ATTEMPTS} attempts`);
}

/**
 * Returns the puzzle that `description` gives, its solution worked out by
 * the solver, or undefined if the solver can't finish it. A puzzle started
 * already is made this way from its save, which is far quicker than making
 * it from its seed.
 */
export function readHedgerowPuzzle(description: PuzzleDescription): HedgerowPuzzle | undefined {
    const grid = createHedgerowGrid({ rows: description.rows, cols: description.cols });
    const result = createHedgeSolver({ grid, clues: description.clues }).solve();
    return result.isFinished ? { grid, clues: description.clues, solution: result.sides } : undefined;
}

/** Returns each square's clue: how many of its sides `hedge` runs along. */
export function readClues(grid: HedgerowGrid, hedge: Readonly<Uint8Array>): Int8Array {
    const clues = new Int8Array(grid.cellCount);
    for (let cell = 0; cell < grid.cellCount; cell++) {
        for (let i = 0; i < 4; i++) if (hedge[grid.cellSides[cell * 4 + i]] === HEDGE) clues[cell]++;
    }
    return clues;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many hedges to draw before giving up. Every level stays far below it. */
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
function takeCluesAway(clues: Int8Array, solution: Readonly<Uint8Array>, solver: HedgeSolver, random: Random): void {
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
