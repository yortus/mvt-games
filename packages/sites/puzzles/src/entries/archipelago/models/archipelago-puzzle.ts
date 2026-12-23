import { createRandom } from '@mvtjs/game-kit/random';
import { createBridgeSolver } from './bridge-solver';
import { drawRandomArchipelago } from './draw-random-archipelago';
import type { LevelSettings } from './levels';
import type { PuzzleDescription } from './puzzle-save';
import { createSeaChart, type SeaChart } from './sea-chart';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A sea to bridge: its chart, with its islands and their numbers, and its one solution. */
export interface ArchipelagoPuzzle {
    readonly chart: SeaChart;
    /** Each link's bridges in the solution: 0, 1 or 2. */
    readonly solution: Readonly<Int8Array>;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ArchipelagoPuzzleOptions {
    /** Any whole number. The same seed always makes the same puzzle. */
    readonly seed: number;
    /** The sea's size, and how crowded it is with islands. */
    readonly settings: LevelSettings;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a puzzle from `seed`. It draws a random archipelago, joined by
 * bridges, and writes on each island how many bridges reach it. Then it
 * hides the bridges, and the solver must work them out again from the
 * numbers. If it can't, the numbers might fit other bridges too, so the
 * maker draws another. So the puzzle has one solution, and you can always
 * find it without a guess.
 */
export function createArchipelagoPuzzle(options: ArchipelagoPuzzleOptions): ArchipelagoPuzzle {
    const { rows, cols, islandShare } = options.settings;
    const random = createRandom({ seed: options.seed });
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
        const { places } = drawRandomArchipelago({ rows, cols, islandShare, random });
        if (!isSpreadOut(places, rows, cols)) continue;
        const puzzle = readArchipelagoPuzzle({ rows, cols, places });
        if (puzzle !== undefined) return puzzle;
    }
    throw new Error(`No ${rows} by ${cols} sea that the rules finish turned up in ${MOST_ATTEMPTS} attempts`);
}

/**
 * Returns the puzzle that `description` gives, its solution worked out by
 * the solver, or undefined if the solver can't finish it. A puzzle started
 * already is made this way from its save, which is far quicker than making
 * it from its seed.
 */
export function readArchipelagoPuzzle(description: PuzzleDescription): ArchipelagoPuzzle | undefined {
    const chart = createSeaChart(description);
    if (chart.islandCount < 2) return undefined;
    const result = createBridgeSolver({ chart }).solve();
    return result.isFinished ? { chart, solution: result.bridges } : undefined;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many archipelagos to draw before giving up. Every level stays far below it. */
const MOST_ATTEMPTS = 2000;

/** Whether `places` has an island in its top and bottom rows, and its left and right columns, so the sea fills its chart, and none of it is wasted. */
function isSpreadOut(places: Readonly<Int8Array>, rows: number, cols: number): boolean {
    let top = false;
    let bottom = false;
    let left = false;
    let right = false;
    for (let i = 0; i < cols; i++) {
        top ||= places[i] >= 0;
        bottom ||= places[(rows - 1) * cols + i] >= 0;
    }
    for (let i = 0; i < rows; i++) {
        left ||= places[i * cols] >= 0;
        right ||= places[i * cols + cols - 1] >= 0;
    }
    return top && bottom && left && right;
}
