import type { Random } from '@mvtjs/game-kit/random';
import { createCanvasCycle } from '../../shared';
import { WATERCOLOURS } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const GRID_COLUMNS = 168;
export const GRID_ROWS = 125;

/** How wet the paper is before the first drop. */
export const PAPERS = ['Dry', 'Damp', 'Soaked'] as const;

/**
 * Watercolour on paper, as a grid of cells. Water runs from cell to cell and
 * takes the colour with it. It dries fastest at the edge of a patch, so more
 * runs outward to replace it, and leaves its colour there.
 */
export interface WetPaperModel {
    /** Four numbers for each cell: how much red, green and blue its paint takes away, and how wet it is. */
    readonly cells: Uint8Array;
    /** Changes whenever the cells do. */
    readonly version: number;
    /** How much of the paint is still there, from 0 to 1. */
    readonly strength: number;
    /** Which of `PAPERS` it is. */
    paperIndex: number;
    /** Lets a drop of paint fall, at a place given as shares of the width and the height. */
    readonly addDrop: (x: number, y: number) => void;
    readonly startNew: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface WetPaperModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createWetPaperModel({ random }: WetPaperModelOptions): WetPaperModel {
    const cells = new Uint8Array(CELL_COUNT * 4);
    const water = new Float32Array(CELL_COUNT);
    /** How deep each cell is inside a wet patch, from 0 to 1. */
    const depth = new Float32Array(CELL_COUNT);
    /** The colour that's in the water, and the colour that has settled on the paper, three numbers for each cell. */
    const floating = new Float32Array(CELL_COUNT * 3);
    const settled = new Float32Array(CELL_COUNT * 3);
    /** How well each cell of the paper holds water back, from its grain. */
    const grain = new Float32Array(CELL_COUNT);
    const plan: Dab[] = [];
    let nextDab = 0;
    let paperIndex = 1;
    let version = 0;
    let owedMs = 0;
    let visitorDropCount = 0;
    const cycle = createCanvasCycle({ paintSeconds: 44, restSeconds: 34, startProgress: 0.30, onBlank: startSheet });
    startSheet();
    // Let the first dabs run a little, so that they don't look stamped
    for (let i = 0; i < 6; i++) step();
    writeCells();

    return {
        cells,
        get version() {
            return version;
        },
        get strength() {
            return cycle.strength;
        },
        get paperIndex() {
            return paperIndex;
        },
        set paperIndex(value) {
            paperIndex = value;
            wetSheet();
        },

        addDrop(x, y) {
            const colour = WATERCOLOURS.petals[Math.floor(visitorDropCount++ / 6) % WATERCOLOURS.petals.length];
            const [column, row] = [x * GRID_COLUMNS, y * GRID_ROWS];
            paintDab({ fromX: column, fromY: row, toX: column, toY: row, size: random.between(5, 8), colour, strength: 1.1, wetness: 1.1, at: 0 });
        },
        startNew: cycle.startNew,

        update(deltaMs) {
            cycle.update(deltaMs);
            addPlannedDabs();
            // The water moves in steps of one size, so it runs the same way on a slow screen as on a fast one
            owedMs = Math.min(owedMs + deltaMs, 3 * STEP_MS);
            if (owedMs < STEP_MS) return;
            while (owedMs >= STEP_MS) {
                step();
                owedMs -= STEP_MS;
            }
            writeCells();
        },
    };

    function startSheet(): void {
        floating.fill(0);
        settled.fill(0);
        depth.fill(0);
        const phase = random.between(0, 100);
        for (let i = 0; i < CELL_COUNT; i++) {
            const [column, row] = [i % GRID_COLUMNS, Math.floor(i / GRID_COLUMNS)];
            const rough = Math.sin(column * 0.31 + phase + 2 * Math.sin(row * 0.17)) * Math.sin(row * 0.27 - phase + 2 * Math.sin(column * 0.13));
            grain[i] = 0.5 + 0.30 * rough + random.between(-0.13, 0.13);
        }
        water.fill(0);
        wetSheet();
        planFlowers();
        nextDab = 0;
        addPlannedDabs();
    }

    function wetSheet(): void {
        for (let i = 0; i < CELL_COUNT; i++) water[i] = Math.max(water[i], START_WATER[paperIndex] * (0.75 + 0.5 * grain[i]));
    }

    /** Plans some loose flowers and leaves: where each dab goes, and when. */
    function planFlowers(): void {
        plan.length = 0;
        const turn = random.between(0, 6.28);
        const flowerCount = 4;
        for (let i = 0; i < flowerCount; i++) {
            // Round the middle of the sheet, and never on top of each other
            const angle = turn + (i * 2 * Math.PI) / flowerCount + random.between(-0.25, 0.25);
            const middleX = GRID_COLUMNS * (0.5 + 0.255 * Math.cos(angle));
            const middleY = GRID_ROWS * (0.48 + 0.235 * Math.sin(angle));
            const size = random.between(15, 20);
            const colour = WATERCOLOURS.petals[(i + Math.floor(turn * 3)) % WATERCOLOURS.petals.length];
            const other = WATERCOLOURS.petals[(i + 1 + Math.floor(turn * 3)) % WATERCOLOURS.petals.length];
            const start = i / flowerCount;
            for (let petal = 0; petal < 6; petal++) {
                const way = angle + petal * 1.047 + random.between(-0.2, 0.2);
                const [alongX, alongY] = [Math.cos(way), Math.sin(way)];
                plan.push({
                    fromX: middleX + alongX * size * 0.42, fromY: middleY + alongY * size * 0.42,
                    toX: middleX + alongX * size * random.between(0.85, 1.10), toY: middleY + alongY * size * random.between(0.85, 1.10),
                    size: size * random.between(0.24, 0.36), colour: random.next() < 0.75 ? colour : other,
                    strength: random.between(0.45, 1.15), wetness: random.between(0.6, 1.1), at: start + petal * 0.022,
                });
            }
            plan.push({ fromX: middleX, fromY: middleY, toX: middleX, toY: middleY, size: size * 0.22, colour: WATERCOLOURS.heart, strength: 1.7, wetness: 0.5, at: start + 0.150 });
            for (let leaf = 0; leaf < 3; leaf++) {
                const way = angle + (leaf - 1) * 0.75 + random.between(-0.2, 0.2);
                const [alongX, alongY] = [Math.cos(way), Math.sin(way)];
                plan.push({
                    fromX: keepWithin(middleX + alongX * size * 1.45, GRID_COLUMNS), fromY: keepWithin(middleY + alongY * size * 1.45, GRID_ROWS),
                    toX: keepWithin(middleX + alongX * size * random.between(2.0, 2.5), GRID_COLUMNS), toY: keepWithin(middleY + alongY * size * random.between(2.0, 2.5), GRID_ROWS),
                    size: random.between(2.2, 4.2), colour: WATERCOLOURS.leaves[random.nextIndex(WATERCOLOURS.leaves.length)],
                    strength: random.between(0.6, 1.2), wetness: random.between(0.5, 0.9), at: start + 0.175 + leaf * 0.020,
                });
            }
        }
        plan.sort((a, b) => a.at - b.at);
    }

    function addPlannedDabs(): void {
        while (nextDab < plan.length && plan[nextDab].at <= cycle.progress) paintDab(plan[nextDab++]);
    }

    /** Puts paint and water down along a short line. The paper round it is wetted first, if it's that kind of paper. */
    function paintDab({ fromX, fromY, toX, toY, size, colour, strength, wetness }: Dab): void {
        const halo = START_WATER[paperIndex] === 0 ? 1 : 7;
        const [alongX, alongY] = [toX - fromX, toY - fromY];
        const length = alongX * alongX + alongY * alongY;
        const [lowColumn, highColumn] = [Math.max(1, Math.floor(Math.min(fromX, toX) - size - halo)), Math.min(GRID_COLUMNS - 2, Math.ceil(Math.max(fromX, toX) + size + halo))];
        const [lowRow, highRow] = [Math.max(1, Math.floor(Math.min(fromY, toY) - size - halo)), Math.min(GRID_ROWS - 2, Math.ceil(Math.max(fromY, toY) + size + halo))];
        for (let row = lowRow; row <= highRow; row++) {
            for (let column = lowColumn; column <= highColumn; column++) {
                const share = length === 0 ? 0 : Math.max(0, Math.min(1, ((column - fromX) * alongX + (row - fromY) * alongY) / length));
                const off = Math.hypot(column - fromX - alongX * share, row - fromY - alongY * share);
                const i = row * GRID_COLUMNS + column;
                if (off < size + halo) water[i] = Math.max(water[i], START_WATER[paperIndex]);
                const cover = Math.min(1, size * (0.90 + 0.20 * grain[i]) - off);
                if (cover <= 0) continue;
                water[i] = Math.max(water[i], wetness * cover);
                for (let each = 0; each < 3; each++) floating[i * 3 + each] += colour[each] * strength * cover * 0.80;
            }
        }
    }

    function step(): void {
        // How deep inside a wet patch each cell is, from its neighbours
        for (let row = 1; row < GRID_ROWS - 1; row++) {
            for (let i = row * GRID_COLUMNS + 1, end = i + GRID_COLUMNS - 2; i < end; i++) {
                const isWet = water[i] > WET ? 1 : 0;
                depth[i] = isWet * (0.16 + 0.21 * (depth[i - 1] + depth[i + 1] + depth[i - GRID_COLUMNS] + depth[i + GRID_COLUMNS]));
            }
        }
        for (let row = 1; row < GRID_ROWS - 1; row++) {
            for (let i = row * GRID_COLUMNS + 1, end = i + GRID_COLUMNS - 2; i < end; i++) {
                if (water[i] > WET || water[i + 1] > WET) runBetween(i, i + 1);
                if (water[i] > WET || water[i + GRID_COLUMNS] > WET) runBetween(i, i + GRID_COLUMNS);
            }
        }
        const drying = DRYING[paperIndex];
        for (let i = 0; i < CELL_COUNT; i++) {
            const at = i * 3;
            if (water[i] <= WET) {
                if (water[i] === 0) continue;
                // It has dried, and what was in the water is on the paper now
                water[i] = 0;
                for (let each = at; each < at + 3; each++) {
                    settled[each] += floating[each];
                    floating[each] = 0;
                }
                continue;
            }
            water[i] = Math.max(0, water[i] - drying * (1 + 4.5 * (1 - depth[i])));
            // Colour settles slowly, sooner in the hollows of the paper, and fresh water lifts a little of it again
            const settling = 0.0022 * (1.4 - grain[i]) / (0.25 + water[i]);
            const lifting = 0.0015 * Math.min(1, water[i]);
            for (let each = at; each < at + 3; each++) {
                const moved = floating[each] * settling - settled[each] * lifting;
                settled[each] += moved;
                floating[each] -= moved;
            }
        }
    }

    /** Lets water run between two neighbours, with the colour in it. */
    function runBetween(a: number, b: number): void {
        // The edge of a patch dries first, so water is always drawn that way
        const slope = water[a] - water[b] + 0.10 * (grain[a] - grain[b]) + 1.30 * (depth[a] - depth[b]) * Math.min(water[a], water[b]);
        const from = slope > 0 ? a : b;
        const to = slope > 0 ? b : a;
        const held = water[from];
        // Dry paper holds the water back, until there's enough of it to break through
        if (held <= WET || (water[to] <= WET && held < 0.34 + 0.75 * grain[to])) return;
        const run = Math.min(held * 0.20, Math.abs(slope) * 0.17);
        const share = run / held;
        water[from] -= run;
        water[to] += run;
        for (let each = 0; each < 3; each++) {
            const source = from * 3 + each;
            const target = to * 3 + each;
            const taken = floating[source] * share;
            floating[source] -= taken;
            floating[target] += taken;
            // Colour also spreads through still water
            const spread = (floating[source] - floating[target]) * 0.005;
            floating[source] -= spread;
            floating[target] += spread;
        }
    }

    function writeCells(): void {
        for (let i = 0; i < CELL_COUNT; i++) {
            for (let each = 0; each < 3; each++) cells[i * 4 + each] = Math.min(255, (floating[i * 3 + each] + settled[i * 3 + each]) * COLOUR_SCALE);
            cells[i * 4 + 3] = Math.min(255, water[i] * 170);
        }
        version++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A touch of a brush, from one place to another, in cells. */
interface Dab {
    readonly fromX: number;
    readonly fromY: number;
    readonly toX: number;
    readonly toY: number;
    readonly size: number;
    readonly colour: readonly [number, number, number];
    readonly strength: number;
    readonly wetness: number;
    /** When it's painted, as a share of the whole painting. */
    readonly at: number;
}

/** The least distance from a leaf's middle to the edge of the sheet. */
const MARGIN = 7;

function keepWithin(at: number, size: number): number {
    return Math.max(MARGIN, Math.min(size - MARGIN, at));
}

const CELL_COUNT = GRID_COLUMNS * GRID_ROWS;
const STEP_MS = 1000 / 30;
/** Less water than this is dry. */
const WET = 0.012;
/** How wet each kind of paper starts, and how fast it dries in a step. */
const START_WATER: readonly number[] = [0, 0.09, 0.42];
const DRYING: readonly number[] = [0.0024, 0.0017, 0.0013];
/** A cell's number for a colour that takes away as much as one full wash. */
const COLOUR_SCALE = 110;
