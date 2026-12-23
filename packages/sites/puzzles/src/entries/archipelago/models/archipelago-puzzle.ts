import { createRandom } from '@mvtjs/game-kit/random';
import { createBridgeSolver, type Reasoning } from './bridge-solver';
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
    /** The sea's size, how crowded it is with islands, and how far the reasoning goes that it needs. */
    readonly settings: LevelSettings;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a puzzle from `seed`. It draws a random archipelago, joined by
 * bridges, and writes on each island how many bridges reach it. Then it
 * hides the bridges, and the solver must work them out again from the
 * numbers, reasoning as far as the level's settings say. If it can't, the
 * numbers might fit other bridges too, or need more reasoning than the
 * level asks for, so the maker draws another. It draws another too if the
 * solver can finish reasoning less far, as the level below does, since then
 * the puzzle is too easy for the level. And it draws another if too many
 * islands are free starts, whose numbers fill every link they have. So the
 * puzzle has one solution, and you can always find it without a guess.
 */
export function createArchipelagoPuzzle(options: ArchipelagoPuzzleOptions): ArchipelagoPuzzle {
    const { rows, cols, islandShare, doubleChance, loopChance, reasoning, freeStartShare } = options.settings;
    const random = createRandom({ seed: options.seed });
    const lessFar = LESS_FAR[reasoning];
    for (let attempt = 0; attempt < MOST_ATTEMPTS; attempt++) {
        const { places } = drawRandomArchipelago({ rows, cols, islandShare, doubleChance, loopChance, random });
        if (!isSpreadOut(places, rows, cols)) continue;
        const chart = createSeaChart({ rows, cols, places });
        if (chart.islandCount < 2 || countFreeStarts(chart) > chart.islandCount * freeStartShare) continue;
        const result = createBridgeSolver({ chart, reasoning }).solve();
        if (!result.isFinished) continue;
        if (lessFar !== undefined && createBridgeSolver({ chart, reasoning: lessFar }).solve().isFinished) continue;
        return { chart, solution: result.bridges };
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
const MOST_ATTEMPTS = 5000;

/** For each way of reasoning, the one before it, which the level below needs, or undefined for the first. */
const LESS_FAR: Readonly<Record<Reasoning, Reasoning | undefined>> = {
    'counting': undefined,
    'joined': 'counting',
    'what-if': 'joined',
};

/** How many of `chart`'s islands are free starts: their numbers fill every link they have, with two bridges each. */
function countFreeStarts(chart: SeaChart): number {
    let count = 0;
    for (let island = 0; island < chart.islandCount; island++) {
        let room = 0;
        for (let i = 0; i < 4; i++) if (chart.islandLinks[island * 4 + i] >= 0) room += 2;
        if (chart.clues[island] === room) count++;
    }
    return count;
}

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
