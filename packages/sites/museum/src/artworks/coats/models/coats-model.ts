import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An animal whose coat the visitor can grow. */
export interface Coat {
    readonly name: string;
    /** The balance that its pattern starts from. */
    readonly balance: number;
    /** How much farther each chemical spreads down the coat than across it, where 1 is as far. */
    readonly stretch: number;
}

export const COATS_TO_CHOOSE: readonly Coat[] = [
    { name: 'Leopard', balance: 0.1, stretch: 1 },
    { name: 'Zebra', balance: 0.5, stretch: 2.4 },
    { name: 'Giraffe', balance: 0.88, stretch: 1 },
    { name: 'Fish', balance: 0.5, stretch: 1 },
];

/**
 * A patch of skin, in small cells. In each cell, colour is on, off or
 * between. Colour nearby switches a cell on, and colour a little farther off
 * switches it off. That alone makes the pattern, from a few scattered flecks.
 */
export interface CoatsModel {
    readonly columns: number;
    readonly rows: number;
    /** How much colour each cell has, from -1 to 1, a row at a time. */
    readonly colours: Float32Array;
    /** Goes up whenever the colours change. A settled coat stays as it is. */
    readonly version: number;
    /** Which of `COATS_TO_CHOOSE` it is. To change it starts the coat again. */
    coatIndex: number;
    /** From 0, for spots, through 0.5, for stripes, to 1, for a net. */
    balance: number;
    /** Starts a spot at a cell. */
    readonly startSpot: (column: number, row: number) => void;
    /** Washes the pattern off, all but a few flecks. */
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CoatsModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCoatsModel({ random, columns, rows }: CoatsModelOptions): CoatsModel {
    const size = columns * rows;
    const colours = new Float32Array(size);
    const near = new Float32Array(size);
    const far = new Float32Array(size);
    const scratch = new Float32Array(size);
    let coatIndex = 0;
    let balance = COATS_TO_CHOOSE[0].balance;
    let version = 0;
    let waitMs = 0;
    let isSettled = false;
    startAgain();
    // The visitor finds it with its first spots showing
    for (let i = 0; i < 36; i++) step();

    return {
        columns,
        rows,
        colours,
        startAgain,
        get version() {
            return version;
        },
        get coatIndex() {
            return coatIndex;
        },
        set coatIndex(value) {
            coatIndex = value;
            balance = COATS_TO_CHOOSE[value].balance;
            startAgain();
        },
        get balance() {
            return balance;
        },
        set balance(value) {
            balance = value;
            isSettled = false;
        },

        startSpot(column, row) {
            const from = Math.max(0, Math.floor(row - SPOT_REACH));
            const to = Math.min(rows - 1, Math.ceil(row + SPOT_REACH));
            for (let y = from; y <= to; y++) {
                for (let x = Math.max(0, Math.floor(column - SPOT_REACH)); x <= Math.min(columns - 1, Math.ceil(column + SPOT_REACH)); x++) {
                    if (Math.hypot(x - column, y - row) <= SPOT_REACH) colours[y * columns + x] = 1;
                }
            }
            isSettled = false;
            version++;
        },

        update(deltaMs) {
            if (deltaMs === 0 || isSettled) return;
            waitMs = Math.min(3 * STEP_MS, waitMs + deltaMs);
            while (waitMs >= STEP_MS) {
                waitMs -= STEP_MS;
                step();
            }
        },
    };

    function startAgain(): void {
        for (let i = 0; i < size; i++) colours[i] = -0.35 + random.between(-0.02, 0.02);
        for (let i = 0; i < FLECKS; i++) colours[random.nextIndex(size)] = 0.9;
        isSettled = false;
        version++;
    }

    function step(): void {
        const { stretch } = COATS_TO_CHOOSE[coatIndex];
        spread(near, NEAR_REACH, Math.round(NEAR_REACH * stretch));
        spread(far, FAR_REACH, Math.round(FAR_REACH * stretch));
        const bias = (balance - 0.5) * 0.36;
        let changes = 0;
        for (let i = 0; i < size; i++) {
            const change = (Math.tanh(STRENGTH * (near[i] - 0.93 * far[i] + bias)) - colours[i]) * RATE;
            colours[i] += change;
            changes += Math.abs(change);
        }
        isSettled = changes < 0.0001 * size;
        version++;
    }

    /** Spreads the colours out evenly as far as each reach, twice over, so that they thin out toward the edge. */
    function spread(target: Float32Array, across: number, down: number): void {
        blurRows(colours, scratch, across);
        blurRows(scratch, target, across);
        blurColumns(target, scratch, down);
        blurColumns(scratch, target, down);
    }

    function blurRows(source: Float32Array, target: Float32Array, reach: number): void {
        const share = 1 / (2 * reach + 1);
        for (let y = 0; y < rows; y++) {
            const start = y * columns;
            const end = start + columns - 1;
            let sum = source[start] * (reach + 1);
            for (let x = 0; x < reach; x++) sum += source[start + x];
            for (let at = start; at <= end; at++) {
                sum += source[Math.min(end, at + reach)] - (at === start ? source[start] : source[Math.max(start, at - reach - 1)]);
                target[at] = sum * share;
            }
        }
    }

    function blurColumns(source: Float32Array, target: Float32Array, reach: number): void {
        const share = 1 / (2 * reach + 1);
        const last = (rows - 1) * columns;
        for (let x = 0; x < columns; x++) {
            let sum = source[x] * (reach + 1);
            for (let y = 0; y < reach; y++) sum += source[y * columns + x];
            for (let y = 0; y < rows; y++) {
                const added = Math.min(last, (y + reach) * columns);
                const dropped = Math.max(0, (y - reach - 1) * columns);
                sum += source[added + x] - source[dropped + x];
                target[y * columns + x] = sum * share;
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const STEP_MS = 33;
/** How far each chemical spreads, in cells. */
const NEAR_REACH = 1;
const FAR_REACH = 4;
const STRENGTH = 5;
const RATE = 0.09;
const SPOT_REACH = 2.6;
/** How many cells have some colour to start with. */
const FLECKS = 260;
