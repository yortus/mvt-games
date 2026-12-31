import { type CubeFox, findCubePlace, FOX_SPACE } from './create-cube-foxes';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One of the smaller cubes, as a larger one comes apart. */
export interface SplitCube {
    /** Where its middle is while the eight are together, and where it ends up. */
    readonly together: Triple;
    readonly apart: Triple;
    /** Its larger cube's colour, and its own. */
    readonly from: Triple;
    readonly to: Triple;
    /** When it starts to move, from 0 to 1, and when the first of the eight does. Until then, the larger cube is still whole. */
    readonly start: number;
    readonly firstStart: number;
    /** The larger cube's middle, on one of the eight, which stands in for all of them while it's whole. */
    readonly whole: Triple | undefined;
    /** Whether it's drawn while the eight are together, and once they're apart. In between, it grows or shrinks away. */
    readonly isBefore: boolean;
    readonly isAfter: boolean;
}

export type Triple = readonly [number, number, number];

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SplitCubesOptions {
    /** The fox in each size of cube, the largest first. Each size is half the one before. */
    readonly foxes: readonly CubeFox[];
    /** How much of its place a cube fills. The rest is a gap between it and the next. */
    readonly fill: number;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Lists how each size of cube comes apart into the next. The cubes deep inside
 * the fox are left out, since there are thousands of them. A visitor can still
 * see between the cubes to the ones just below, so which are left out matters:
 * a fox leaves out the same ones as it finishes one change and as it starts
 * the next, or some of its inside would appear or vanish at once.
 */
export function listSplitCubes({ foxes, fill }: SplitCubesOptions): SplitCube[][] {
    const drawn = foxes.map((_, i) => findDrawn(foxes, i));
    return foxes.slice(1).map((smaller, i) => listSplit({ larger: foxes[i], smaller, drawnBefore: drawn[i], drawnAfter: drawn[i + 1], fill }));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

interface SplitOptions extends Omit<SplitCubesOptions, 'foxes'> {
    readonly larger: CubeFox;
    readonly smaller: CubeFox;
    /** Whether each cube of the larger and the smaller size is drawn. */
    readonly drawnBefore: Uint8Array;
    readonly drawnAfter: Uint8Array;
}

function listSplit({ larger, smaller, drawnBefore, drawnAfter, fill }: SplitOptions): SplitCube[] {
    const { count, side } = smaller;
    const cubes: SplitCube[] = [];
    // Together, the eight are drawn in, so that they look like one cube with a gap round it
    const drawIn = (at: number, index: number): number => at + (0.5 - (index & 1)) * side * (1 - fill);
    forEachCube(count, (column, layer, row) => {
        const parent = findParent(larger, column, layer, row);
        const place = findCubePlace(count, column, layer, row);
        const isBefore = drawnBefore[parent] === 1;
        const isAfter = drawnAfter[place] === 1;
        if (!isBefore && !isAfter) return;
        const before = readTriple(larger.colours, parent);
        const after = readTriple(smaller.colours, place);
        const apart: Triple = [(column + 0.5) * side - FOX_SPACE / 2, (layer + 0.5) * side, (row + 0.5) * side - FOX_SPACE / 2];
        cubes.push({
            together: [drawIn(apart[0], column), drawIn(apart[1], layer), drawIn(apart[2], row)],
            apart,
            from: before[0] >= 0 ? before : after,
            to: after[0] >= 0 ? after : before,
            start: findStart(count, column, layer, row),
            firstStart: Math.min(...PARTS.map(([x, y, z]) => findStart(count, (column & ~1) + x, (layer & ~1) + y, (row & ~1) + z))),
            whole: ((column | layer | row) & 1) === 0 ? [apart[0] + side / 2, apart[1] + side / 2, apart[2] + side / 2] : undefined,
            isBefore,
            isAfter,
        });
    });
    return cubes;
}

/**
 * Returns whether each cube of one size is drawn, as 1 or 0. It is if one of
 * its sides is in the open, or was in the size before, or is about to be in
 * the size after, for any of the cubes that it comes apart into.
 */
function findDrawn(foxes: readonly CubeFox[], index: number): Uint8Array {
    const fox = foxes[index];
    const { count } = fox;
    const larger = index > 0 ? foxes[index - 1] : undefined;
    const smaller = index < foxes.length - 1 ? foxes[index + 1] : undefined;
    const drawn = new Uint8Array(count ** 3);
    const isLargerSolid = larger && ((column: number, layer: number, row: number): boolean => isSolid(larger, column >> 1, layer >> 1, row >> 1));
    forEachCube(count, (column, layer, row) => {
        if (!isSolid(fox, column, layer, row)) return;
        const isInTheOpen = NEIGHBOURS.some(([x, y, z]) => (
            !isSolid(fox, column + x, layer + y, row + z) || (isLargerSolid !== undefined && !isLargerSolid(column + x, layer + y, row + z))
        ));
        if (isInTheOpen) drawn[findCubePlace(count, column, layer, row)] = 1;
    });
    if (smaller === undefined) return drawn;
    forEachCube(smaller.count, (column, layer, row) => {
        if (!isSolid(fox, column >> 1, layer >> 1, row >> 1)) return;
        if (NEIGHBOURS.some(([x, y, z]) => !isSolid(smaller, column + x, layer + y, row + z))) drawn[findParent(fox, column, layer, row)] = 1;
    });
    return drawn;
}

/** Cubes near the ground start first, and each a little before or after the ones beside it. */
function findStart(count: number, column: number, layer: number, row: number): number {
    return (layer / count) * 0.7 + 0.3 * ((column * 7 + row * 13 + layer * 5) % 11) / 10;
}

/** Where each of the eight is in its larger cube. */
const PARTS: readonly Triple[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const NEIGHBOURS: readonly Triple[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function forEachCube(count: number, use: (column: number, layer: number, row: number) => void): void {
    for (let layer = 0; layer < count; layer++) {
        for (let row = 0; row < count; row++) {
            for (let column = 0; column < count; column++) use(column, layer, row);
        }
    }
}

function isSolid({ count, colours }: CubeFox, column: number, layer: number, row: number): boolean {
    return Math.min(column, layer, row) >= 0 && Math.max(column, layer, row) < count && colours[findCubePlace(count, column, layer, row) * 3] >= 0;
}

/** Returns the place of the larger cube that a smaller one is part of. */
function findParent({ count }: CubeFox, column: number, layer: number, row: number): number {
    return findCubePlace(count, column >> 1, layer >> 1, row >> 1);
}

function readTriple(values: Float32Array, place: number): Triple {
    return [values[place * 3], values[place * 3 + 1], values[place * 3 + 2]];
}
