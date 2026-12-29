import type { Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export const MIN_TABLE = 2;
export const MAX_TABLE = 12;
export const MIN_DOTS = 24;
export const MAX_DOTS = 360;

/**
 * Dots round a circle, numbered from 0, with a line from each to the dot
 * that's `table` times its number, counting on round the circle. The table
 * slides from one whole number to the next, and rests at each. Once the
 * visitor sets it, it stays put for longer, and then slides on from there.
 */
export interface TimesTablesModel {
    /** What each number is multiplied by, from `MIN_TABLE` to `MAX_TABLE`. */
    table: number;
    /** How many dots there are, a whole number from `MIN_DOTS` to `MAX_DOTS`. */
    dotCount: number;
    readonly update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface TimesTablesModelOptions {
    readonly random: Random;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createTimesTablesModel({ random }: TimesTablesModelOptions): TimesTablesModel {
    let table = MIN_TABLE + random.nextIndex(MAX_TABLE - MIN_TABLE);
    let dotCount = 240;
    let restMs = REST_MS;
    // The slide it's on now, or the one that comes after the rest
    let direction = 1;
    let slideFrom = table;
    let slideTo = table;
    let slideMs = 0;

    return {
        get table() {
            return table;
        },
        set table(value) {
            table = Math.max(MIN_TABLE, Math.min(MAX_TABLE, value));
            slideFrom = table;
            slideTo = table;
            restMs = LONG_REST_MS;
        },
        get dotCount() {
            return dotCount;
        },
        set dotCount(value) {
            dotCount = Math.round(Math.max(MIN_DOTS, Math.min(MAX_DOTS, value)));
        },

        update(deltaMs) {
            if (deltaMs === 0) return;
            if (restMs > 0) {
                restMs -= deltaMs;
                if (restMs <= 0) startSlide();
                return;
            }
            slideMs += deltaMs;
            const part = Math.min(1, slideMs / (SLIDE_MS * Math.abs(slideTo - slideFrom)));
            table = slideFrom + (slideTo - slideFrom) * part * part * (3 - 2 * part);
            if (part < 1) return;
            table = slideTo;
            restMs = REST_MS;
        },
    };

    /** Sets off for the next whole number, and turns round at either end. */
    function startSlide(): void {
        if (table >= MAX_TABLE) direction = -1;
        if (table <= MIN_TABLE) direction = 1;
        slideFrom = table;
        slideTo = direction > 0 ? Math.floor(table) + 1 : Math.ceil(table) - 1;
        slideMs = 0;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long it rests at a whole number, and where the visitor leaves it, and how long it takes to slide by one. */
const REST_MS = 4000;
const LONG_REST_MS = 12_000;
const SLIDE_MS = 9000;
