import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type MazePhase = 'growing' | 'filling' | 'solved' | 'sweeping';

/** The four ways out of a cell. A cell's openings are the sum of those that aren't walled off. */
export const UP = 1;
export const RIGHT = 2;
export const DOWN = 4;
export const LEFT = 8;

/** How a maze can grow, by where it grows on from: the newest cell, any cell, or the one as often as the other. */
export const MAZE_SHAPES = ['Winding', 'Mixed', 'Bushy'] as const;

/** A maze that grows, is solved, and is swept away for the next. */
export interface MazeModel {
    readonly columns: number;
    readonly rows: number;
    readonly phase: MazePhase;
    /** Each cell's openings, a row at a time. 0 for one that the maze hasn't reached. */
    readonly openings: Uint8Array;
    /** How many cells the water runs through to reach each cell. 0 while it's dry, and 1 where the water comes in. */
    readonly depths: Uint16Array;
    /** The openings that the way through uses, in the cells that it goes through. */
    readonly way: Uint8Array;
    /** The cell that the maze is growing from. */
    readonly tip: number;
    /** The cell that the way through leads to. */
    readonly goal: number;
    /** How much has been swept away, from 0 to 1, from the top left to the bottom right. */
    readonly swept: number;
    /** Goes up whenever a cell changes. */
    readonly version: number;
    /** Which of `MAZE_SHAPES` it grows in. To change it grows a new maze. */
    shapeIndex: number;
    /** How fast everything happens, where 1 is as usual. */
    speed: number;
    /** Fills the maze with water again, to find the way to another cell. Ignored while the maze grows or is swept away. */
    readonly findWayTo: (column: number, row: number) => void;
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MazeModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMazeModel({ random, columns, rows }: MazeModelOptions): MazeModel {
    const size = columns * rows;
    const openings = new Uint8Array(size);
    const depths = new Uint16Array(size);
    const way = new Uint8Array(size);
    /** The cells that the maze may still grow from. */
    const growing: number[] = [];
    /** The cells that the water has reached, in order, and how many of them it has run on from. */
    const wet = new Uint16Array(size);
    let wetCount = 0;
    let runCount = 0;
    let phase: MazePhase = 'growing';
    let phaseMs = 0;
    let tip = 0;
    let goal = size - 1;
    let shapeIndex = 0;
    let speed = 1;
    let version = 0;
    startAgain();
    // The visitor finds it part grown
    for (let i = 0; i < size * 0.9; i++) grow();

    return {
        columns,
        rows,
        openings,
        depths,
        way,
        startAgain,
        get phase() {
            return phase;
        },
        get tip() {
            return tip;
        },
        get goal() {
            return goal;
        },
        get swept() {
            return phase === 'sweeping' ? Math.min(1, phaseMs / SWEEP_MS) : 0;
        },
        get version() {
            return version;
        },
        get shapeIndex() {
            return shapeIndex;
        },
        set shapeIndex(value) {
            shapeIndex = value;
            startAgain();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        findWayTo(column, row) {
            if (phase === 'growing' || phase === 'sweeping') return;
            goal = clamp(row, rows - 1) * columns + clamp(column, columns - 1);
            startFilling();
        },

        update(deltaMs) {
            const ms = Math.min(deltaMs, MOST_MS) * speed;
            if (ms === 0) return;
            phaseMs += ms;
            switch (phase) {
                case 'growing':
                    while (phaseMs >= GROW_MS && growing.length > 0) {
                        phaseMs -= GROW_MS;
                        grow();
                    }
                    if (growing.length === 0) startFilling();
                    break;
                case 'filling':
                    while (phaseMs >= FILL_MS && depths[goal] === 0) {
                        phaseMs -= FILL_MS;
                        runOn();
                    }
                    if (depths[goal] > 0) {
                        markWay();
                        startPhase('solved');
                    }
                    break;
                case 'solved':
                    if (phaseMs >= SOLVED_MS) startPhase('sweeping');
                    break;
                case 'sweeping':
                    if (phaseMs >= SWEEP_MS) startAgain();
                    break;
            }
        },
    };

    function startPhase(next: MazePhase): void {
        phase = next;
        phaseMs = 0;
        version++;
    }

    function startAgain(): void {
        openings.fill(0);
        depths.fill(0);
        way.fill(0);
        goal = size - 1;
        tip = random.nextIndex(size);
        growing.length = 0;
        growing.push(tip);
        startPhase('growing');
    }

    /** Grows into one more cell, or gives up on one that has nowhere left to grow. */
    function grow(): void {
        if (growing.length === 0) return;
        const pick = random.next() < NEWEST_SHARES[shapeIndex] ? growing.length - 1 : random.nextIndex(growing.length);
        const cell = growing[pick];
        let choices = 0;
        let chosen = 0;
        for (let i = 0; i < WAYS.length; i++) {
            const beyond = findBeyond(cell, WAYS[i]);
            if (beyond === undefined || openings[beyond] !== 0) continue;
            // Each choice is as likely as the others, however many there turn out to be
            choices++;
            if (random.nextIndex(choices) === 0) chosen = WAYS[i];
        }
        tip = cell;
        version++;
        if (choices === 0) {
            growing.splice(pick, 1);
            return;
        }
        const next = findBeyond(cell, chosen);
        if (next === undefined) return;
        openings[cell] |= chosen;
        openings[next] |= turnBack(chosen);
        tip = next;
        growing.push(next);
    }

    function startFilling(): void {
        depths.fill(0);
        way.fill(0);
        depths[0] = 1;
        wet[0] = 0;
        wetCount = 1;
        runCount = 0;
        startPhase('filling');
    }

    /** The water runs on from every cell that it has only just reached. */
    function runOn(): void {
        const end = wetCount;
        while (runCount < end) {
            const cell = wet[runCount];
            runCount++;
            for (let i = 0; i < WAYS.length; i++) {
                if ((openings[cell] & WAYS[i]) === 0) continue;
                const beyond = findBeyond(cell, WAYS[i]);
                if (beyond === undefined || depths[beyond] !== 0) continue;
                depths[beyond] = depths[cell] + 1;
                wet[wetCount] = beyond;
                wetCount++;
            }
        }
        version++;
    }

    /** Marks the way back from the goal, by going to a shallower cell each time. */
    function markWay(): void {
        let cell = goal;
        while (depths[cell] > 1) {
            for (let i = 0; i < WAYS.length; i++) {
                const beyond = (openings[cell] & WAYS[i]) === 0 ? undefined : findBeyond(cell, WAYS[i]);
                if (beyond === undefined || depths[beyond] !== depths[cell] - 1) continue;
                way[cell] |= WAYS[i];
                way[beyond] |= turnBack(WAYS[i]);
                cell = beyond;
                break;
            }
        }
    }

    /** Returns the cell on one side of another, or `undefined` past the edge. */
    function findBeyond(cell: number, side: number): number | undefined {
        const column = cell % columns;
        if (side === UP) return cell >= columns ? cell - columns : undefined;
        if (side === DOWN) return cell < size - columns ? cell + columns : undefined;
        if (side === LEFT) return column > 0 ? cell - 1 : undefined;
        return column < columns - 1 ? cell + 1 : undefined;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WAYS: readonly number[] = [UP, RIGHT, DOWN, LEFT];
/** How often each shape grows on from its newest cell. */
const NEWEST_SHARES: readonly number[] = [1, 0.6, 0];
const GROW_MS = 9;
const FILL_MS = 24;
const SOLVED_MS = 9000;
const SWEEP_MS = 1800;
const MOST_MS = 100;

/** Returns the way back: down for up, and left for right. */
function turnBack(side: number): number {
    return side < DOWN ? side << 2 : side >> 2;
}

function clamp(value: number, most: number): number {
    return Math.max(0, Math.min(most, value));
}
