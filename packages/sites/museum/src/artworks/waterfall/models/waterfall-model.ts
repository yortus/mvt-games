import { drawWaterfall, WATERFALL_COLUMNS, WATERFALL_NUMBERS, WATERFALL_ROWS } from './draw-waterfall';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const TIMES_OF_DAY = ['Day', 'Dusk', 'Night'] as const;

/** A picture whose squares never change. Only the colours that their numbers stand for do, and two sets of those go round and round. */
export interface WaterfallModel {
    /** Each square's number, a row at a time from the top. */
    readonly squares: Uint8Array;
    /** How many places the falling water's colours have been passed along, and the pool's. */
    readonly fallSteps: number;
    readonly poolSteps: number;
    /** The number that's picked out, or undefined while none is. */
    readonly heldNumber: number | undefined;
    /** How fast the colours are passed along. 1 is the usual speed, and 0 holds them still. */
    flow: number;
    /** Which of `TIMES_OF_DAY` the colours are for. */
    timeIndex: number;
    /** Picks out every square with the same number as the one at this place. */
    readonly hold: (column: number, row: number) => void;
    readonly release: () => void;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createWaterfallModel(): WaterfallModel {
    const squares = drawWaterfall();
    let flow = 1;
    let timeIndex = 0;
    let heldNumber: number | undefined;
    /** How far the two sets have been passed along, in places. */
    let fallPlaces = 0;
    let poolPlaces = 0;

    return {
        squares,
        get fallSteps() {
            return Math.floor(fallPlaces);
        },
        get poolSteps() {
            return Math.floor(poolPlaces);
        },
        get heldNumber() {
            return heldNumber;
        },
        get flow() {
            return flow;
        },
        set flow(value) {
            flow = value;
        },
        get timeIndex() {
            return timeIndex;
        },
        set timeIndex(value) {
            timeIndex = value;
        },
        hold(column, row) {
            if (column < 0 || row < 0 || column >= WATERFALL_COLUMNS || row >= WATERFALL_ROWS) return;
            const number = squares[Math.floor(row) * WATERFALL_COLUMNS + Math.floor(column)];
            if (number !== WATERFALL_NUMBERS.edge.first) heldNumber = number;
        },
        release() {
            heldNumber = undefined;
        },
        update(deltaMs) {
            // Slower while a number is picked out, so that the visitor can watch its colour change
            const seconds = (flow * (heldNumber === undefined ? 1 : HELD_SPEED) * deltaMs) / 1000;
            fallPlaces = (fallPlaces + seconds * FALL_RATE) % WATERFALL_NUMBERS.fall.count;
            poolPlaces = (poolPlaces + seconds * POOL_RATE) % WATERFALL_NUMBERS.pool.count;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many places a second the colours are passed along. */
const FALL_RATE = 13;
const POOL_RATE = 5;
const HELD_SPEED = 0.3;
