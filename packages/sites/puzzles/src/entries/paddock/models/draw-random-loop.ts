import type { Random } from '@mvtjs/game-kit/random';
import type { PaddockGrid } from './paddock-grid';
import { CROSS, FENCE } from './side-states';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface RandomLoopOptions {
    readonly grid: PaddockGrid;
    readonly random: Random;
    /** How much of the grid the paddock covers, as a share of its squares. */
    readonly cover: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Returns a random fence, as `FENCE` or `CROSS` for each side of `grid`. It
 * is one closed loop that never touches or crosses itself.
 *
 * It grows a paddock, a patch of squares, from one square, a square at a
 * time, and the fence is the patch's outline. A square joins only if it
 * touches the patch along a side, and if the squares round it that are
 * outside the patch stay joined to one another. Then the patch has no holes,
 * and two of its squares never meet only at a corner. So its outline is a
 * single loop. A square that would make the patch thick is less likely to
 * join than one that makes it reach out, so the fence wanders.
 */
export function drawRandomLoop(options: RandomLoopOptions): Uint8Array {
    const { grid, random, cover } = options;
    const { rows, cols, cellCount } = grid;
    const isInside = new Uint8Array(cellCount);
    const target = Math.max(1, Math.round(cellCount * cover));

    // The squares next to the patch, which may join it, kept in a list that a square is swapped out of
    const frontier: number[] = [];
    const isOnFrontier = new Uint8Array(cellCount);
    const first = random.nextIndex(cellCount);
    let size = 0;
    join(first);

    let misses = 0;
    while (size < target && frontier.length > 0 && misses < frontier.length * MOST_MISSES_PER_SQUARE) {
        const index = random.nextIndex(frontier.length);
        const cell = frontier[index];
        if (!canJoin(cell)) {
            misses++;
            continue;
        }
        // A square with more of the patch round it is less likely to join, so the patch grows arms
        const neighbours = countInsideNeighbours(cell);
        if (random.next() > JOIN_CHANCE[neighbours]) {
            misses++;
            continue;
        }
        misses = 0;
        frontier[index] = frontier[frontier.length - 1];
        frontier.pop();
        isOnFrontier[cell] = 0;
        join(cell);
    }

    const fence = new Uint8Array(grid.sideCount);
    for (let side = 0; side < grid.sideCount; side++) {
        const a = grid.sideCellA[side];
        const b = grid.sideCellB[side];
        const insideA = a >= 0 && isInside[a] === 1;
        const insideB = b >= 0 && isInside[b] === 1;
        fence[side] = insideA !== insideB ? FENCE : CROSS;
    }
    return fence;

    function join(cell: number): void {
        isInside[cell] = 1;
        size++;
        const row = Math.floor(cell / cols);
        const col = cell % cols;
        for (let i = 0; i < 4; i++) {
            const r = row + STEP_ROWS[i];
            const c = col + STEP_COLS[i];
            if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
            const next = r * cols + c;
            if (isInside[next] === 1 || isOnFrontier[next] === 1) continue;
            isOnFrontier[next] = 1;
            frontier.push(next);
        }
    }

    /** Whether a square is in the patch. Squares past the border never are. */
    function isIn(row: number, col: number): boolean {
        return row >= 0 && row < rows && col >= 0 && col < cols && isInside[row * cols + col] === 1;
    }

    function countInsideNeighbours(cell: number): number {
        const row = Math.floor(cell / cols);
        const col = cell % cols;
        let count = 0;
        for (let i = 0; i < 4; i++) if (isIn(row + STEP_ROWS[i], col + STEP_COLS[i])) count++;
        return count;
    }

    /**
     * Whether `cell` can join the patch and leave its outline one loop. Its
     * eight neighbours, read round in a ring, must hold one unbroken run of
     * squares in the patch, so the squares outside stay joined round it. And
     * a corner square in the patch must have a side square in the patch
     * beside it, so the patch never meets itself only at a corner.
     */
    function canJoin(cell: number): boolean {
        const row = Math.floor(cell / cols);
        const col = cell % cols;
        let runs = 0;
        let last = isIn(row + RING_ROWS[7], col + RING_COLS[7]);
        for (let i = 0; i < 8; i++) {
            const inside = isIn(row + RING_ROWS[i], col + RING_COLS[i]);
            if (inside && !last) runs++;
            last = inside;
        }
        if (runs !== 1) return false;
        // The corners, at the odd places round the ring, each between two side squares
        for (let i = 1; i < 8; i += 2) {
            if (!isIn(row + RING_ROWS[i], col + RING_COLS[i])) continue;
            const before = isIn(row + RING_ROWS[i - 1], col + RING_COLS[i - 1]);
            const after = isIn(row + RING_ROWS[(i + 1) % 8], col + RING_COLS[(i + 1) % 8]);
            if (!before && !after) return false;
        }
        return true;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The four squares beside a square: above, right, below and left. */
const STEP_ROWS: readonly number[] = [-1, 0, 1, 0];
const STEP_COLS: readonly number[] = [0, 1, 0, -1];

/** A square's eight neighbours, clockwise from the one above: side squares at the even places, corner squares at the odd. */
const RING_ROWS: readonly number[] = [-1, -1, 0, 1, 1, 1, 0, -1];
const RING_COLS: readonly number[] = [0, 1, 1, 1, 0, -1, -1, -1];

/** The chance that a square that can join does, by how many of its four side squares are in the patch already. */
const JOIN_CHANCE: readonly number[] = [0, 1, 0.45, 0.2, 1];

/** How many squares in a row may fail to join, for each square that might, before the patch stops growing. */
const MOST_MISSES_PER_SQUARE = 20;
