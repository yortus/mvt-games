import type { HedgerowGrid } from './hedgerow-grid';
import { CROSS, HEDGE, UNKNOWN } from './side-states';

/**
 * Counts the hedges that meet `clues`, up to `most`, by trying every way,
 * with no rules of the solver's. It hedges or crosses out each side in turn,
 * row by row, and backs up as soon as a post or a square can no longer be
 * right. A hedge that keeps every post and clue is counted if it is a
 * single loop. Returns the count, and the first hedge found. It is slow,
 * so it is for small grids only, to check the solver against.
 */
export function countSolutions(grid: HedgerowGrid, clues: Readonly<Int8Array>, most: number): { count: number; first: Uint8Array | undefined } {
    const { rows, cols, acrossCount, sideCount, cellSides, postSides, sidePostA, sidePostB, sideCellA, sideCellB } = grid;
    // The sides in an order that finishes each row's posts and squares as soon as it can
    const order: number[] = [];
    for (let row = 0; row <= rows; row++) {
        for (let col = 0; col < cols; col++) order.push(row * cols + col);
        if (row < rows) for (let col = 0; col <= cols; col++) order.push(acrossCount + row * (cols + 1) + col);
    }
    const sides = new Uint8Array(sideCount);
    let count = 0;
    let first: Uint8Array | undefined;
    search(0);
    return { count, first };

    function search(index: number): void {
        if (count >= most) return;
        if (index === order.length) {
            if (isOneLoop()) {
                count++;
                first ??= sides.slice();
            }
            return;
        }
        const side = order[index];
        for (const state of [HEDGE, CROSS]) {
            sides[side] = state;
            if (canStillBeRight(side)) search(index + 1);
        }
        sides[side] = UNKNOWN;
    }

    function canStillBeRight(side: number): boolean {
        return isPostPossible(sidePostA[side]) && isPostPossible(sidePostB[side])
            && isCellPossible(sideCellA[side]) && isCellPossible(sideCellB[side]);
    }

    function isPostPossible(post: number): boolean {
        let hedges = 0;
        let unknowns = 0;
        for (let i = 0; i < 4; i++) {
            const side = postSides[post * 4 + i];
            if (side < 0) continue;
            if (sides[side] === HEDGE) hedges++;
            else if (sides[side] === UNKNOWN) unknowns++;
        }
        if (hedges > 2) return false;
        return unknowns > 0 || hedges === 0 || hedges === 2;
    }

    function isCellPossible(cell: number): boolean {
        if (cell < 0 || clues[cell] < 0) return true;
        let hedges = 0;
        let unknowns = 0;
        for (let i = 0; i < 4; i++) {
            const state = sides[cellSides[cell * 4 + i]];
            if (state === HEDGE) hedges++;
            else if (state === UNKNOWN) unknowns++;
        }
        return hedges <= clues[cell] && hedges + unknowns >= clues[cell];
    }

    /** Whether the hedges, each post with two or none, join up into one loop. */
    function isOneLoop(): boolean {
        let start = -1;
        let hedgeCount = 0;
        for (let side = 0; side < sideCount; side++) {
            if (sides[side] !== HEDGE) continue;
            hedgeCount++;
            if (start < 0) start = side;
        }
        if (start < 0) return false;
        // Walk round from the first hedge, and count the sides passed before getting back to it
        let previous = sidePostA[start];
        let post = sidePostB[start];
        let walked = 1;
        while (post !== sidePostA[start]) {
            let next = -1;
            for (let i = 0; i < 4 && next < 0; i++) {
                const side = postSides[post * 4 + i];
                if (side < 0 || sides[side] !== HEDGE) continue;
                const other = sidePostA[side] === post ? sidePostB[side] : sidePostA[side];
                if (other !== previous) next = other;
            }
            previous = post;
            post = next;
            walked++;
        }
        return walked === hedgeCount;
    }
}
