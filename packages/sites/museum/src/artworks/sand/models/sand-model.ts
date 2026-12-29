import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** How many colours of sand there are. Each is a number from 1. An empty square is 0. */
export const SAND_COLOURS = 6;
/** What a square holds that is part of a ledge. */
export const WOOD = 255;

/**
 * Coloured sand between two sheets of glass, with ledges for it to run down.
 * The frame can be turned over, and turns itself over once the sand has lain
 * still for a while. The ledges look the same either way up.
 */
export interface SandModel {
    readonly columns: number;
    readonly rows: number;
    /** What each square holds, a row at a time: 0, a colour, or `WOOD`. */
    readonly squares: Uint8Array;
    /** How far over the frame is, from 0 to 1, as it turns. The sand lies still in it until it lands. */
    readonly turned: number;
    /** Goes up whenever a square changes. */
    readonly version: number;
    /** How easily the grains slide, from 0, for damp sand that stands up steeply, to 1, for dry sand. */
    dryness: number;
    readonly turnOver: () => void;
    /** Pours some sand in round a place, unless the frame is as full as it should be. Ignored while the frame turns. */
    readonly pour: (column: number, row: number) => void;
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SandModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSandModel({ random, columns, rows }: SandModelOptions): SandModel {
    const size = columns * rows;
    const squares = new Uint8Array(size);
    let dryness = 0.9;
    let version = 0;
    let turningMs = 0;
    let isTurning = false;
    let waitMs = 0;
    let stillMs = 0;
    let pourCount = 0;
    let stepCount = 0;
    startAgain();

    return {
        columns,
        rows,
        squares,
        startAgain,
        get turned() {
            return isTurning ? turningMs / TURN_MS : 0;
        },
        get version() {
            return version;
        },
        get dryness() {
            return dryness;
        },
        set dryness(value) {
            dryness = value;
            stillMs = 0;
        },

        turnOver() {
            isTurning = true;
        },

        pour(column, row) {
            if (isTurning || countGrains() > MOST_SAND * size) return;
            const colour = 1 + (Math.floor(pourCount / GRAINS_OF_A_COLOUR) % SAND_COLOURS);
            for (let i = 0; i < 26; i++) {
                const atColumn = Math.floor(column + random.between(-POUR_REACH, POUR_REACH));
                const atRow = Math.floor(row + random.between(-POUR_REACH, POUR_REACH));
                if (atColumn < 0 || atColumn >= columns || atRow < 0 || atRow >= rows || squares[atRow * columns + atColumn] !== 0) continue;
                squares[atRow * columns + atColumn] = colour;
                pourCount++;
            }
            stillMs = 0;
            version++;
        },

        update(deltaMs) {
            if (isTurning) {
                turningMs += deltaMs;
                if (turningMs >= TURN_MS) land();
                return;
            }
            waitMs = Math.min(4 * STEP_MS, waitMs + deltaMs);
            while (waitMs >= STEP_MS) {
                waitMs -= STEP_MS;
                stillMs = step() > FEW_GRAINS ? 0 : stillMs + STEP_MS;
            }
            if (stillMs >= STILL_MS) isTurning = true;
        },
    };

    function startAgain(): void {
        squares.fill(0);
        addLedges();
        // Bands of sand, piled in the top as if the frame had just been turned over
        const depth = Math.floor(rows * 0.25);
        for (let row = 0; row < depth; row++) {
            const colour = 1 + Math.floor((row / depth) * SAND_COLOURS);
            for (let i = row * columns; i < (row + 1) * columns; i++) if (squares[i] === 0) squares[i] = colour;
        }
        isTurning = false;
        turningMs = 0;
        stillMs = 0;
        waitMs = 0;
        version++;
    }

    /** Adds each ledge, and the one that it turns into when the frame is upside down. */
    function addLedges(): void {
        for (const [fromColumn, fromRow, toColumn, toRow] of LEDGES) {
            const steps = 2 * columns;
            for (let i = 0; i <= steps; i++) {
                const column = Math.min(columns - 1, Math.floor((fromColumn + ((toColumn - fromColumn) * i) / steps) * columns));
                const row = Math.min(rows - 3, Math.floor((fromRow + ((toRow - fromRow) * i) / steps) * rows));
                for (let thick = 0; thick < 3; thick++) {
                    const at = (row + thick) * columns + column;
                    squares[at] = WOOD;
                    squares[size - 1 - at] = WOOD;
                }
            }
        }
    }

    /** Turns every square half way round, which leaves the sand just where it looks to be once the frame stands level again. */
    function land(): void {
        squares.reverse();
        isTurning = false;
        turningMs = 0;
        stillMs = 0;
        waitMs = 0;
        version++;
    }

    /** Moves every grain that can move one square down, from the bottom row up. Returns how many moved. */
    function step(): number {
        let moved = 0;
        stepCount++;
        for (let row = rows - 2; row >= 0; row--) {
            // One way along and then the other, so that the sand doesn't lean to one side
            const isLeftFirst = ((row + stepCount) & 1) === 0;
            for (let i = 0; i < columns; i++) {
                const column = isLeftFirst ? i : columns - 1 - i;
                const at = row * columns + column;
                const grain = squares[at];
                if (grain === 0 || grain === WOOD) continue;
                const to = findWayDown(at, column);
                if (to === at) continue;
                squares[to] = grain;
                squares[at] = 0;
                moved++;
            }
        }
        if (moved > 0) version++;
        return moved;
    }

    /** Returns the square that a grain moves to, which is its own when it has nowhere to go. */
    function findWayDown(at: number, column: number): number {
        const below = at + columns;
        if (squares[below] === 0) return below;
        const side = random.next() < 0.5 ? -1 : 1;
        for (let i = 0; i < 2; i++) {
            const across = i === 0 ? side : -side;
            if (column + across < 0 || column + across >= columns) continue;
            // Damp sand slides only where the drop is two squares deep
            const isClear = squares[at + across] === 0 && squares[below + across] === 0;
            if (!isClear) continue;
            const isSteep = below + columns >= size || squares[below + columns + across] === 0;
            if (isSteep || random.next() < dryness * dryness) return below + across;
        }
        return at;
    }

    function countGrains(): number {
        let count = 0;
        for (let i = 0; i < size; i++) if (squares[i] !== 0 && squares[i] !== WOOD) count++;
        return count;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STEP_MS = 14;
const TURN_MS = 1500;
/** How long the sand lies still before the frame turns itself over, and how few moving grains count as still. */
const STILL_MS = 7000;
const FEW_GRAINS = 2;
/** The most of the frame that sand can fill, so that there's always room for it to run. */
const MOST_SAND = 0.42;
const POUR_REACH = 3.5;
const GRAINS_OF_A_COLOUR = 900;
/** The ledges in the top half. Most are as steep as a heap of sand, so that it runs off them. Each goes from one end to the other, as shares of the frame across and down. Each has a partner in the bottom half. */
const LEDGES: readonly (readonly [number, number, number, number])[] = [
    [0.08, 0.27, 0.24, 0.41],
    [0.92, 0.27, 0.76, 0.41],
    [0.455, 0.27, 0.33, 0.38],
    [0.545, 0.27, 0.67, 0.38],
    [0.46, 0.44, 0.54, 0.44],
];
