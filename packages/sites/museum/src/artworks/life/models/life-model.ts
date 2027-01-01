import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What the wall can start from: a muddle of squares, seven of them, one long line, or four guns that fire at one another. */
export const LIFE_STARTS = ['Random', 'Seven', 'Line', 'Guns'] as const;

/**
 * Conway's Game of Life, on a wall whose edges join up, so that whatever
 * leaves on one side comes back on the other.
 */
export interface LifeModel {
    readonly columns: number;
    readonly rows: number;
    /**
     * How many generations each square has been alive for, a row at a time.
     * It's below 0 for a dead one, by how many generations ago it died, and
     * 0 for one that has never lived.
     */
    readonly lives: Int16Array;
    readonly generation: number;
    /** Goes up whenever a square changes. */
    readonly version: number;
    /** How many generations go by in a second. 0 holds it still. */
    speed: number;
    /** Which of `LIFE_STARTS` the wall starts from. To change it starts the wall again. */
    startIndex: number;
    /** Brings some of the squares round a place to life. */
    readonly scatter: (column: number, row: number) => void;
    readonly startAgain: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface LifeModelOptions {
    readonly random: Random;
    readonly columns: number;
    readonly rows: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createLifeModel({ random, columns, rows }: LifeModelOptions): LifeModel {
    const size = columns * rows;
    const lives = new Int16Array(size);
    const counts = new Uint8Array(size);
    /** Which squares were alive at the last look, to tell whether the wall has settled. */
    const lastLook = new Uint8Array(size);
    let startIndex = 0;
    let speed = USUAL_SPEED;
    let generation = 0;
    let version = 0;
    let waitMs = 0;
    startAgain();
    // The visitor finds it well under way
    for (let i = 0; i < 90; i++) step();

    return {
        columns,
        rows,
        lives,
        scatter: (column, row) => { scatterRound(column, row, TOUCH_REACH, 0.45); },
        startAgain,
        get generation() {
            return generation;
        },
        get version() {
            return version;
        },
        get speed() {
            return speed;
        },
        set speed(value) {
            speed = value;
        },
        get startIndex() {
            return startIndex;
        },
        set startIndex(value) {
            startIndex = value;
            startAgain();
        },

        update(deltaMs) {
            if (deltaMs === 0 || speed <= 0) return;
            const stepMs = 1000 / speed;
            waitMs = Math.min(3 * stepMs, waitMs + deltaMs);
            while (waitMs >= stepMs) {
                waitMs -= stepMs;
                step();
            }
        },
    };

    function startAgain(): void {
        lives.fill(0);
        lastLook.fill(0);
        generation = 0;
        waitMs = 0;
        const middleColumn = Math.floor(columns / 2);
        const middleRow = Math.floor(rows / 2);
        switch (LIFE_STARTS[startIndex]) {
            case 'Random':
                for (let i = 0; i < size; i++) if (random.next() < 0.28) lives[i] = 1;
                break;
            case 'Seven':
                place(SEVEN_SQUARES, middleColumn - 3, middleRow - 1);
                break;
            case 'Line':
                for (let column = Math.floor(columns * 0.1); column < columns * 0.9; column++) lives[middleRow * columns + column] = 1;
                break;
            case 'Guns':
                // Each pair fires at the other, and where the shots meet they vanish. That only happens at the right distance apart
                place(GUN, 8, 6);
                place(GUN, 8 + GUNS_APART, 7, true);
                place(GUN, columns - 44 - GUNS_APART, rows - 15, false, true);
                place(GUN, columns - 44, rows - 16, true, true);
                break;
        }
        version++;
    }

    function step(): void {
        countNeighbours();
        for (let i = 0; i < size; i++) {
            const life = lives[i];
            if (counts[i] === 3 || (counts[i] === 2 && life > 0)) lives[i] = life > 0 ? Math.min(MOST_GENERATIONS, life + 1) : 1;
            else if (life !== 0) lives[i] = life > 0 ? -1 : Math.max(-MOST_GENERATIONS, life - 1);
        }
        generation++;
        version++;
        if (generation % LOOK_EVERY === 0) lookForChange();
    }

    /** Counts each square's living neighbours, by adding every living square to the eight round it. */
    function countNeighbours(): void {
        counts.fill(0);
        for (let row = 0; row < rows; row++) {
            const here = row * columns;
            const above = (row === 0 ? rows - 1 : row - 1) * columns;
            const below = (row === rows - 1 ? 0 : row + 1) * columns;
            for (let column = 0; column < columns; column++) {
                if (lives[here + column] <= 0) continue;
                const left = column === 0 ? columns - 1 : column - 1;
                const right = column === columns - 1 ? 0 : column + 1;
                counts[above + left]++;
                counts[above + column]++;
                counts[above + right]++;
                counts[here + left]++;
                counts[here + right]++;
                counts[below + left]++;
                counts[below + column]++;
                counts[below + right]++;
            }
        }
    }

    /** Scatters some new life when hardly a square has changed since the last look, all but the ones that blink. The guns are left to fire. */
    function lookForChange(): void {
        let changes = 0;
        for (let i = 0; i < size; i++) {
            const isAlive = lives[i] > 0 ? 1 : 0;
            if (isAlive !== lastLook[i]) changes++;
            lastLook[i] = isAlive;
        }
        if (changes > SETTLED_CHANGES || LIFE_STARTS[startIndex] === 'Guns') return;
        for (let i = 0; i < 3; i++) scatterRound(random.nextIndex(columns), random.nextIndex(rows), 9, 0.4);
    }

    function scatterRound(column: number, row: number, reach: number, share: number): void {
        for (let down = -reach; down <= reach; down++) {
            for (let across = -reach; across <= reach; across++) {
                if (across * across + down * down > reach * reach || random.next() > share) continue;
                bringToLife(Math.floor(column) + across, Math.floor(row) + down);
            }
        }
        version++;
    }

    function place(pattern: readonly string[], column: number, row: number, isFlippedAcross = false, isFlippedDown = false): void {
        for (let down = 0; down < pattern.length; down++) {
            const line = pattern[isFlippedDown ? pattern.length - 1 - down : down];
            for (let across = 0; across < line.length; across++) {
                if (line[isFlippedAcross ? line.length - 1 - across : across] === 'O') bringToLife(column + across, row + down);
            }
        }
    }

    function bringToLife(column: number, row: number): void {
        const at = ((row + rows) % rows) * columns + ((column + columns) % columns);
        if (lives[at] <= 0) lives[at] = 1;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const USUAL_SPEED = 9;
const MOST_GENERATIONS = 2000;
const TOUCH_REACH = 3;
/** How often to look, in generations. Most things that blink come round again in a number of generations that goes into this. */
const LOOK_EVERY = 60;
const SETTLED_CHANGES = 50;
const GUNS_APART = 85;

/** It takes thousands of generations to settle. */
const SEVEN_SQUARES: readonly string[] = [
    '.O.....',
    '...O...',
    'OO..OOO',
];
/** It fires a shape that crawls away, every thirty generations. Bill Gosper's team found it in 1970. */
const GUN: readonly string[] = [
    '........................O...........',
    '......................O.O...........',
    '............OO......OO............OO',
    '...........O...O....OO............OO',
    'OO........O.....O...OO..............',
    'OO........O...O.OO....O.O...........',
    '..........O.....O.......O...........',
    '...........O...O....................',
    '............OO......................',
];
