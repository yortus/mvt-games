import { findNoise, findThreshold, pickHeight, pickShade } from '../../shared';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The picture's size, in squares, with the strip that lists its colours along the bottom. */
export const WATERFALL_COLUMNS = 160;
export const WATERFALL_ROWS = 128;

/** What the numbers stand for: where each set of shades starts, and how many there are. The two sets for the water go round and round. */
export const WATERFALL_NUMBERS = {
    sky: { first: 0, count: 8 },
    hills: { first: 8, count: 4 },
    rock: { first: 12, count: 8 },
    leaves: { first: 20, count: 8 },
    fall: { first: 28, count: 8 },
    pool: { first: 36, count: 8 },
    foam: { first: 44, count: 4 },
    edge: { first: 48, count: 1 },
} as const;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Draws the whole picture once, as a number for each square, a row at a time from the top. */
export function drawWaterfall(): Uint8Array {
    const { sky, hills, rock, leaves, fall, pool, foam, edge } = WATERFALL_NUMBERS;
    const squares = new Uint8Array(WATERFALL_COLUMNS * WATERFALL_ROWS);
    for (let row = 0; row < WATERFALL_ROWS; row++) {
        for (let column = 0; column < WATERFALL_COLUMNS; column++) squares[row * WATERFALL_COLUMNS + column] = pickNumber(column, row);
    }
    return squares;

    function pickNumber(column: number, row: number): number {
        if (row >= STRIP_ROW) return row < STRIP_ROW + 2 ? edge.first : Math.floor((column / WATERFALL_COLUMNS) * edge.first);
        const front = pickFrontNumber(column, row);
        if (front !== undefined) return front;
        const cliffTop = findCliffTop(column);
        if (row >= findShore(column)) return pickPoolNumber(column, row);
        const fallNumber = pickFallNumber(column, row);
        if (fallNumber !== undefined) return fallNumber;
        if (row >= cliffTop) return pickCliffNumber(column, row, row - cliffTop);
        // Trees along the top of the cliff
        const crowns = 9 * findNoise(column / 7 + 40, 3) + 5 * findNoise(column / 2.6, 9);
        if (row > cliffTop - crowns + 1 && Math.abs(column - FALL_MIDDLE) > 21) {
            return leaves.first + pickShade(0.15 + 0.55 * findNoise(column / 2.2, row / 2.2) + 0.03 * (cliffTop - row), leaves.count, column, row);
        }
        const hillTop = 37 - 13 * findNoise(column / 34 + 7, 1) - 5 * findNoise(column / 11, 2);
        if (row > hillTop) return hills.first + pickShade((row - hillTop) / 26 + 0.25 * findNoise(column / 5, row / 3), hills.count, column, row);
        // A few long clouds, in the palest shades of the sky
        const cloud = Math.max(0, findNoise(column / 24 + 3, row / 4) - 0.6) * 3.2;
        return sky.first + pickShade(Math.max(row / 44, cloud > 0 ? 0.72 + cloud : 0), sky.count, column, row);
    }

    /** The water that falls, or the foam where it lands, or undefined for a place that's neither. */
    function pickFallNumber(column: number, row: number): number | undefined {
        const drop = row - LIP_ROW;
        const half = 15 + 0.045 * drop + 2.4 * findNoise(row / 9, column < FALL_MIDDLE ? 5 : 11);
        const out = Math.abs(column - FALL_MIDDLE);
        if (out > half || drop < -3) return undefined;
        // The river, just before it goes over
        if (drop < 0) return fall.first + ((Math.floor(findNoise(column / 5, row) * 9) + drop + 8) % fall.count);
        // A ledge that sticks out half way down, with the water parting round it
        const ledge = Math.hypot((column - FALL_MIDDLE + 4) / 6.5, (drop - 27) / 5.5) + 0.75 * (findNoise(column / 2.6, row / 2.2) - 0.45);
        if (ledge < 1) return ledge > 0.72 && drop < 27 ? foam.first + pickShade(findNoise(column, row), foam.count, column, row) : rock.first + pickShade(0.62 - 0.5 * (drop - 22) / 10 + 0.3 * findNoise(column / 2, row / 2), rock.count, column, row);
        // It speeds up as it falls, so the bands get longer. Each thread of water is out of step with the next
        const thread = 13 * findNoise(column / 1.6, 1) + 6 * pickHeight(column, 5) + (drop > 27 && ledge < 1.9 ? 2 : 0);
        const beat = 5.2 * Math.sqrt(drop + 3) + thread;
        return fall.first + (Math.floor(beat) % fall.count);
    }

    function pickPoolNumber(column: number, row: number): number {
        const deep = row - POOL_ROW;
        const out = Math.hypot((column - FALL_MIDDLE) / 1.15, deep * 3);
        const spray = findNoise(column / 2.4, row / 1.4);
        if (out < 20 + 9 * spray) return foam.first + Math.floor(4 * pickHeight(column, row)) % foam.count;
        if (out < 34 && spray > 0.62) return foam.first + pickShade(spray, foam.count, column, row);
        // Rings that spread from where the water lands, broken up by the small waves between them
        const beat = 0.42 * out + 4 * findNoise(column / 7, row / 1.8) + 2.5 * findNoise(column / 2.5, row);
        return pool.first + (Math.floor(beat) % pool.count);
    }

    function pickCliffNumber(column: number, row: number, depth: number): number {
        const isWest = column < FALL_MIDDLE;
        const toFall = Math.abs(column - FALL_MIDDLE) - 16;
        // Ledges, lit from above, with cracks between them
        const block = findNoise(column / 9 + 20, row / 4.5 + 0.5 * findNoise(column / 6, 7));
        const under = findNoise(column / 9 + 20, (row + 1.6) / 4.5 + 0.5 * findNoise(column / 6, 7));
        const grain = findNoise(column / 1.7, row / 1.3);
        const light = 0.38 + 1.5 * (block - under) + 0.32 * (block - 0.5) + 0.22 * (grain - 0.5) + (isWest ? 0.12 : -0.06) - 0.0035 * depth - 0.18 * Math.exp(-toFall / 4);
        // Grass over the edge, moss on the wet rock, and ferns that hang down
        const hang = 3 + 9 * findNoise(column / 3.1, 17) ** 2 * 1.6;
        if (depth < hang) return leaves.first + pickShade(0.85 - 0.09 * depth + 0.3 * (grain - 0.5), leaves.count, column, row);
        const moss = findNoise(column / 8 + 60, row / 7) + 0.25 * Math.exp(-toFall / 9);
        if (moss > 0.66 && grain > 0.32) return leaves.first + pickShade(0.12 + 0.75 * light + 0.3 * (grain - 0.5), leaves.count, column, row);
        return rock.first + pickShade(light, rock.count, column, row);
    }

    /** What stands in front of everything: rocks and ferns in the two bottom corners. */
    function pickFrontNumber(column: number, row: number): number | undefined {
        const toEdge = Math.min(column, WATERFALL_COLUMNS - 1 - column);
        const isWest = column < FALL_MIDDLE;
        const rockTop = (isWest ? 103 : 107) + 0.026 * toEdge * toEdge - 6 * findNoise(column / 9, isWest ? 31 : 33);
        const fern = 12 * Math.abs(Math.sin(column * 0.55 + (isWest ? 0 : 1.4))) * findNoise(column / 4, 51);
        if (row > rockTop - fern && row <= rockTop + 2 && toEdge < 34) return leaves.first + pickShade(0.55 * findNoise(column / 1.5, row / 2), leaves.count, column, row);
        if (row > rockTop) return rock.first + pickShade(0.5 - 0.07 * (row - rockTop) + 0.35 * (findNoise(column / 3, row / 2.4) - 0.5), rock.count, column, row);
        return undefined;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Where the strip of colours starts. */
const STRIP_ROW = 120;
const FALL_MIDDLE = 82;
/** Where the water goes over the edge, and where it lands. */
const LIP_ROW = 36;
const POOL_ROW = 92;

function findCliffTop(column: number): number {
    const out = Math.abs(column - FALL_MIDDLE);
    // The river has worn a notch in the edge
    const notch = 6 * Math.exp(-((out / 20) ** 4));
    return 30 + notch - 7 * findNoise(column / 21 + 90, 4) - Math.min(9, 0.12 * Math.max(0, out - 24)) + (findThreshold(column, 0) > 0.7 ? 1 : 0);
}

function findShore(column: number): number {
    return POOL_ROW - 1 + 3 * findNoise(column / 12, 71) - 1.5 * Math.exp(-(((column - FALL_MIDDLE) / 24) ** 2));
}
