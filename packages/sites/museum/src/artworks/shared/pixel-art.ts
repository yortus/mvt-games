// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns how high a square's threshold is, from 0 to 1, in a pattern four
 * squares wide that repeats. To draw a shade between two colours, draw the
 * second one where the shade is above the threshold. Bryce Bayer published
 * the pattern in 1973.
 */
export function findThreshold(column: number, row: number): number {
    return (BAYER[(row & 3) * 4 + (column & 3)] + 0.5) / 16;
}

/** Returns which of `count` shades to draw a square in, for a shade from 0 to 1. Between two of them, it mixes both in a pattern. */
export function pickShade(shade: number, count: number, column: number, row: number): number {
    const at = Math.max(0, Math.min(1, shade)) * (count - 1);
    const low = Math.floor(at);
    return Math.min(count - 1, low + (at - low > findThreshold(column, row) ? 1 : 0));
}

/** Returns a colour between two, `share` of the way from the first. */
export function mixColours(from: number, to: number, share: number): number {
    const mix = (shift: number): number => {
        const a = (from >> shift) & 255;
        return Math.round(a + (((to >> shift) & 255) - a) * share) << shift;
    };
    return mix(16) | mix(8) | mix(0);
}

/** Returns `count` colours, evenly spaced along a line of colours. */
export function spreadColours(stops: readonly number[], count: number): number[] {
    return Array.from({ length: count }, (_, i) => {
        const at = (i / (count - 1)) * (stops.length - 1);
        const from = Math.min(stops.length - 2, Math.floor(at));
        return mixColours(stops[from], stops[from + 1], at - from);
    });
}

/** Returns a smooth, random height from 0 to 1 for a place. It changes over about one unit, and is the same each time. */
export function findNoise(x: number, y: number): number {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const acrossPart = x - column;
    const downPart = y - row;
    const across = acrossPart * acrossPart * (3 - 2 * acrossPart);
    const down = downPart * downPart * (3 - 2 * downPart);
    const top = pickHeight(column, row) * (1 - across) + pickHeight(column + 1, row) * across;
    const bottom = pickHeight(column, row + 1) * (1 - across) + pickHeight(column + 1, row + 1) * across;
    return top * (1 - down) + bottom * down;
}

/** Returns a random height from 0 to 1 for a whole number of columns and rows, always the same for the same two. */
export function pickHeight(column: number, row: number): number {
    let hash = Math.imul(column, 374_761_393) + Math.imul(row, 668_265_263);
    hash = Math.imul(hash ^ (hash >>> 13), 1_274_126_177);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4_294_967_296;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
