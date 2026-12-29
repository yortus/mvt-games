import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** The rules to choose from, by their usual numbers. The visitor can make the rest for themselves. */
export const CLOTH_RULES: readonly number[] = [30, 90, 110, 45, 73, 150];

/** How many ways three threads can look, when each is one of two colours. */
export const WAYS_TO_LOOK = 8;

/**
 * A cloth that's woven a row at a time. The colour of each thread follows
 * from the three above it, by a rule that has an answer for each way those
 * three can look. The cloth is a tube, so the threads at its two edges are
 * neighbours.
 */
export interface ClothModel {
    readonly columns: number;
    /** How many rows it keeps. An old row makes way for each new one. */
    readonly rows: number;
    /** Whether each thread is coloured, 0 or 1. Row `n` of the cloth is row `n % rows` here. */
    readonly threads: Uint8Array;
    /** The rule that wove each row, in the same order. */
    readonly rowRules: Uint8Array;
    /** How many rows have been woven, and how much of the next one, as a fraction. */
    readonly wovenRows: number;
    /**
     * The rule, from 0 to 255. Its eight binary digits are its eight answers.
     * The three threads, read as a binary number, say which digit to use.
     */
    rule: number;
    /** How many rows it weaves in a second. */
    speed: number;
    /** Changes the rule's answer for one of the eight ways that the three threads can look. */
    readonly changeAnswer: (way: number) => void;
    /** Weaves on from a single coloured thread. */
    readonly startFromOneThread: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ClothModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createClothModel({ random, columns, rows }: ClothModelOptions): ClothModel {
    const threads = new Uint8Array(columns * rows);
    const rowRules = new Uint8Array(rows);
    let rule = CLOTH_RULES[0];
    let speed = USUAL_SPEED;
    let rowCount = 0;
    let share = 0;
    /** How many rows in a row have had every thread alike. */
    let plainRows = 0;
    startFromOneThread();
    // The visitor finds a whole cloth, with a band of each of three rules
    for (const [bandRule, share] of [[90, 0.36], [110, 0.68], [30, 1]]) {
        rule = bandRule;
        while (rowCount < rows * share) weaveRow();
    }

    return {
        columns,
        rows,
        threads,
        rowRules,
        startFromOneThread,
        get wovenRows() {
            return rowCount + share;
        },
        get rule() {
            return rule;
        },
        set rule(value) {
            rule = value;
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },
        changeAnswer(way) {
            rule ^= 1 << way;
        },

        update(deltaMs) {
            share += (Math.min(deltaMs, MOST_MS) / 1000) * speed;
            while (share >= 1) {
                share--;
                weaveRow();
            }
        },
    };

    function startFromOneThread(): void {
        addRow().fill(0)[Math.floor(columns / 2)] = 1;
    }

    /** Returns the next row, to fill in. */
    function addRow(): Uint8Array {
        const row = rowCount % rows;
        rowCount++;
        rowRules[row] = rule;
        return threads.subarray(row * columns, (row + 1) * columns);
    }

    function weaveRow(): void {
        const above = ((rowCount - 1) % rows) * columns;
        const row = addRow();
        let coloured = 0;
        for (let i = 0; i < columns; i++) {
            const left = threads[above + (i === 0 ? columns - 1 : i - 1)];
            const right = threads[above + (i === columns - 1 ? 0 : i + 1)];
            row[i] = (rule >> (left * 4 + threads[above + i] * 2 + right)) & 1;
            coloured += row[i];
        }
        plainRows = coloured === 0 || coloured === columns ? plainRows + 1 : 0;
        if (plainRows < MOST_PLAIN_ROWS) return;
        // Every thread would stay like its neighbours for ever, so a few get tangled
        plainRows = 0;
        for (let i = 0; i < 3; i++) row[random.nextIndex(columns)] ^= 1;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const USUAL_SPEED = 7;
/** The longest frame that it weaves for, so a pause doesn't turn into a long run of rows. */
const MOST_MS = 100;
const MOST_PLAIN_ROWS = 14;
