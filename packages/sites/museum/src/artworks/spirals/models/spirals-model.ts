import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const FEWEST_KINDS = 3;
export const MOST_KINDS = 4;

/**
 * A game of rock, paper, scissors between neighbours, or with a
 * fourth kind. Each kind beats the one before it, and the first beats
 * the last. The edges join up, so every cell has eight neighbours.
 */
export interface SpiralsModel {
    readonly columns: number;
    readonly rows: number;
    /** What each cell is, from 0 to one less than `kindCount`, a row at a time. */
    readonly kinds: Uint8Array;
    /** Goes up whenever a cell changes. */
    readonly version: number;
    /** How many kinds there are. To change it starts again. */
    kindCount: number;
    /** How many rounds they play in a second. */
    speed: number;
    /** Muddles up the cells round a place. */
    readonly muddle: (column: number, row: number) => void;
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SpiralsModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createSpiralsModel({ random, columns, rows }: SpiralsModelOptions): SpiralsModel {
    const kinds = new Uint8Array(columns * rows);
    const next = new Uint8Array(columns * rows);
    let kindCount = FEWEST_KINDS;
    let speed = USUAL_SPEED;
    let version = 0;
    let waitMs = 0;
    startAgain();
    // The visitor finds it with its spirals turning
    for (let i = 0; i < 60; i++) playRound();

    return {
        columns,
        rows,
        kinds,
        startAgain,
        get version() {
            return version;
        },
        get kindCount() {
            return kindCount;
        },
        set kindCount(value) {
            kindCount = value;
            startAgain();
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },

        muddle(column, row) {
            for (let down = -MUDDLE_REACH; down <= MUDDLE_REACH; down++) {
                for (let across = -MUDDLE_REACH; across <= MUDDLE_REACH; across++) {
                    if (across * across + down * down > MUDDLE_REACH * MUDDLE_REACH) continue;
                    const atRow = (Math.floor(row) + down + rows) % rows;
                    kinds[atRow * columns + ((Math.floor(column) + across + columns) % columns)] = random.nextIndex(kindCount);
                }
            }
            version++;
        },

        update(deltaMs) {
            const roundMs = 1000 / speed;
            waitMs = Math.min(2 * roundMs, waitMs + deltaMs);
            while (waitMs >= roundMs) {
                waitMs -= roundMs;
                playRound();
            }
        },
    };

    function startAgain(): void {
        for (let i = 0; i < kinds.length; i++) kinds[i] = random.nextIndex(kindCount);
        version++;
    }

    function playRound(): void {
        const enough = NEIGHBOURS_TO_BEAT[kindCount - FEWEST_KINDS];
        for (let row = 0; row < rows; row++) {
            const here = row * columns;
            const above = (row === 0 ? rows - 1 : row - 1) * columns;
            const below = (row === rows - 1 ? 0 : row + 1) * columns;
            for (let column = 0; column < columns; column++) {
                const left = column === 0 ? columns - 1 : column - 1;
                const right = column === columns - 1 ? 0 : column + 1;
                const kind = kinds[here + column];
                const winner = kind === kindCount - 1 ? 0 : kind + 1;
                const count = (kinds[above + left] === winner ? 1 : 0) + (kinds[above + column] === winner ? 1 : 0) + (kinds[above + right] === winner ? 1 : 0)
                    + (kinds[here + left] === winner ? 1 : 0) + (kinds[here + right] === winner ? 1 : 0)
                    + (kinds[below + left] === winner ? 1 : 0) + (kinds[below + column] === winner ? 1 : 0) + (kinds[below + right] === winner ? 1 : 0);
                next[here + column] = count >= enough ? winner : kind;
            }
        }
        kinds.set(next);
        version++;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const USUAL_SPEED = 12;
const MUDDLE_REACH = 9;
/** How many neighbours it takes to beat a cell, for three kinds and for four. The more kinds there are, the fewer of each are close by. */
const NEIGHBOURS_TO_BEAT: readonly number[] = [3, 2];
