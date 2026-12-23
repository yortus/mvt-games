import type { HedgerowGrid } from './hedgerow-grid';
import { CROSS, HEDGE, UNKNOWN } from './side-states';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * How far a solver reasons, which grades the puzzles the maker makes with it.
 *
 * - `counting`: a square, or a post, at a time, on its own. A square has as
 *   many sides hedged as its clue, and a post two or none. And a hedge never
 *   closes a loop too soon. This is what you can see by looking at one place.
 * - `corners`: also what a square or a post shows of a corner, the two sides
 *   meeting there, told to its neighbour. Say a square's clue and sides show
 *   that one side at a corner is hedged, but not which. The post there then
 *   knows that one of its other two sides is hedged too, since the hedge goes
 *   on past it. What the neighbour works out from that goes no further,
 *   unless it settles a side.
 * - `chains`: what is known of corners is passed on as far as it goes, from
 *   square to post to square, which can reach right across the grid.
 */
export type Reasoning = 'counting' | 'corners' | 'chains';

/** What a solver found: whether it settled every side, and what it knows of each. */
export interface HedgeSolverResult {
    /** Whether every side is settled. Then the clues have this one hedge, and no other. */
    readonly isFinished: boolean;
    /** Whether the clues turned out to have no hedge at all. */
    readonly isBroken: boolean;
    /** Each side, as `UNKNOWN`, `HEDGE` or `CROSS`. */
    readonly sides: Readonly<Uint8Array>;
}

/**
 * Works out a field's hedge from its clues, with rules that a person can
 * follow, and never a guess. Every rule only rules out what can't be. So if
 * the rules settle every side, the clues have this one hedge and no other.
 */
export interface HedgeSolver {
    solve: () => HedgeSolverResult;
    /**
     * Returns whether the rules settle the sides of the squares within
     * `reach` of `cell`, with every other side known to be as `hedge` has
     * it. It is far quicker than `solve`, and it knows more, so if it can't
     * settle them, `solve` can't either, or seldom. The maker asks it first,
     * before it takes a clue away.
     */
    solveNear: (cell: number, reach: number, hedge: Readonly<Uint8Array>) => boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface HedgeSolverOptions {
    readonly grid: HedgerowGrid;
    /** Each square's clue, from 0 to 3, or -1 for a square without one. The solver reads them afresh each time it solves. */
    readonly clues: Readonly<Int8Array>;
    /** How far it reasons. Every way of reasoning is sound, so this changes only how much it works out. Defaults to `chains`, the furthest. */
    readonly reasoning?: Reasoning;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a solver for `clues`. It knows the rules a hedge must keep, and
 * works out what each square and post allows, one at a time.
 *
 * - **A square** with a clue has that many of its four sides hedged.
 * - **A post** has two of its sides hedged, or none. The hedge passes it, or
 *   doesn't come near.
 * - **The loop** is one. A hedge can't close a smaller loop while there's
 *   hedge elsewhere, or a clue unmet.
 *
 * Unless it is only `counting`, it also keeps what it knows of each corner of each
 * square. A corner is the two sides of the square that meet at a post, and
 * the solver knows how many of the two can be hedged: none, one or both, or
 * some of those. A post passes that on to the corner across from it, and a
 * square with a clue passes it on to its other corners. That is how a person
 * sees that a 3 beside a 3 diagonally hedges their far corners, say, without
 * trying it.
 *
 * Each square or post is checked by trying the 16 ways its four sides could
 * be hedged. Each thing known rules out some of the ways, as a set of the 16
 * kept in the bits of a number, so the ways left are found with a few ANDs.
 * Whatever the ways left agree on is settled.
 */
export function createHedgeSolver(options: HedgeSolverOptions): HedgeSolver {
    const { grid, clues } = options;
    const reasoning = options.reasoning ?? 'chains';
    const { rows, cols, cellCount, postCount, sideCount, cellSides, postSides, sidePostA, sidePostB, sideCellA, sideCellB } = grid;
    const postCols = cols + 1;

    // Each corner, at `cell * 4 + corner`, and the post it is at. Each post's corners, from the square to its upper right clockwise, or -1 past the border
    const cornerPost = new Int32Array(cellCount * 4);
    const postCorners = new Int32Array(postCount * 4).fill(-1);
    for (let cell = 0; cell < cellCount; cell++) {
        const row = Math.floor(cell / cols);
        const col = cell % cols;
        for (let corner = 0; corner < 4; corner++) {
            const post = (row + CORNER_ROW[corner]) * postCols + col + CORNER_COL[corner];
            cornerPost[cell * 4 + corner] = post;
            postCorners[post * 4 + CORNER_PLACE_AT_POST[corner]] = cell * 4 + corner;
        }
    }

    // What is known: each side, the counts of hedged sides each corner allows, as bits, and the pieces of hedge, joined at their posts
    const sides = new Uint8Array(sideCount);
    const cornerCounts = new Uint8Array(cellCount * 4);
    const postHedges = new Uint8Array(postCount);
    const piece = new Int32Array(postCount);
    const pieceHedges = new Int32Array(postCount);
    let hedgeCount = 0;
    let unknownCount = sideCount;
    let isBroken = false;

    // The squares and posts to check again, as they might allow less than before: a square as itself, and a post after the squares
    const queue = new Int32Array(cellCount + postCount);
    const isQueued = new Uint8Array(cellCount + postCount);
    let queueHead = 0;
    let queueLength = 0;

    // The sides near a square, for `solveNear`
    const isNear = new Uint8Array(sideCount);

    return {
        solve() {
            startAfresh();
            for (let cell = 0; cell < cellCount; cell++) if (clues[cell] >= 0) enqueue(cell);
            // A post knows nothing of its own, but one in a corner of the grid has only two sides, so they are hedged together or not at all
            enqueue(cellCount);
            enqueue(cellCount + cols);
            enqueue(cellCount + postCount - 1 - cols);
            enqueue(cellCount + postCount - 1);

            do runChecks();
            while (!isBroken && unknownCount > 0 && closeNoLoops());
            return { isFinished: !isBroken && unknownCount === 0, isBroken, sides: sides.slice() };
        },
        solveNear(cell, reach, hedge) {
            startAfresh();
            const row = Math.floor(cell / cols);
            const col = cell % cols;
            const top = Math.max(0, row - reach);
            const bottom = Math.min(rows - 1, row + reach);
            const left = Math.max(0, col - reach);
            const right = Math.min(cols - 1, col + reach);
            for (let r = top; r <= bottom; r++) {
                for (let c = left; c <= right; c++) {
                    for (let i = 0; i < 4; i++) isNear[cellSides[(r * cols + c) * 4 + i]] = 1;
                }
            }
            // Every other side is known, and its hedge joined up, without checking a square or post for it
            let isLoopClosed = false;
            for (let side = 0; side < sideCount; side++) {
                if (isNear[side] === 1) continue;
                sides[side] = hedge[side];
                unknownCount--;
                if (hedge[side] !== HEDGE) continue;
                hedgeCount++;
                postHedges[sidePostA[side]]++;
                postHedges[sidePostB[side]]++;
                const rootA = findPiece(sidePostA[side]);
                const rootB = findPiece(sidePostB[side]);
                if (rootA === rootB) isLoopClosed = true;
                else {
                    piece[rootA] = rootB;
                    pieceHedges[rootB] += pieceHedges[rootA] + 1;
                }
            }
            // The whole hedge is outside, so every side near is crossed out
            let isSettled = isLoopClosed;
            if (!isLoopClosed) {
                for (let side = 0; side < sideCount; side++) {
                    if (isNear[side] === 0) continue;
                    enqueue(cellCount + sidePostA[side]);
                    enqueue(cellCount + sidePostB[side]);
                    if (sideCellA[side] >= 0 && clues[sideCellA[side]] >= 0) enqueue(sideCellA[side]);
                    if (sideCellB[side] >= 0 && clues[sideCellB[side]] >= 0) enqueue(sideCellB[side]);
                }
                do runChecks();
                while (!isBroken && unknownCount > 0 && closeNoLoops());
                isSettled = !isBroken && unknownCount === 0;
            }
            for (let r = top; r <= bottom; r++) {
                for (let c = left; c <= right; c++) {
                    for (let i = 0; i < 4; i++) isNear[cellSides[(r * cols + c) * 4 + i]] = 0;
                }
            }
            return isSettled;
        },
    };

    /** Forgets everything worked out, for a solve to start from nothing. */
    function startAfresh(): void {
        sides.fill(UNKNOWN);
        cornerCounts.fill(ANY_COUNT);
        postHedges.fill(0);
        for (let post = 0; post < postCount; post++) piece[post] = post;
        pieceHedges.fill(0);
        hedgeCount = 0;
        unknownCount = sideCount;
        isBroken = false;
        clearQueue();
    }

    /** Checks squares and posts until none is left to check. */
    function runChecks(): void {
        while (queueLength > 0 && !isBroken) {
            const item = queue[queueHead];
            queueHead = queueHead + 1 === queue.length ? 0 : queueHead + 1;
            queueLength--;
            isQueued[item] = 0;
            if (item < cellCount) checkCell(item);
            else checkPost(item - cellCount);
        }
    }

    /** Works out what a square with a clue allows: the ways that hedge as many of its sides as the clue says, and agree with what is known. */
    function checkCell(cell: number): void {
        const at = cell * 4;
        const ownWays = WAYS_WITH_COUNT[clues[cell]] & findWaysOfSides(cellSides, at);
        if (reasoning === 'counting') {
            settleWays(cellSides, at, ownWays);
            return;
        }
        const ways = ownWays
            & CELL_CORNER_WAYS[cornerCounts[at]] & CELL_CORNER_WAYS[8 + cornerCounts[at + 1]]
            & CELL_CORNER_WAYS[16 + cornerCounts[at + 2]] & CELL_CORNER_WAYS[24 + cornerCounts[at + 3]];
        if (!settleWays(cellSides, at, ways)) return;
        // Only what the square shows on its own is told on, unless corners are passed on as far as they go
        const told = reasoning === 'chains' ? ways : ownWays;
        let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
        for (let left = told; left !== 0; left &= left - 1) {
            const way = 31 - Math.clz32(left & -left);
            c0 |= 1 << BIT_COUNT[way & CELL_CORNER_SIDES[0]];
            c1 |= 1 << BIT_COUNT[way & CELL_CORNER_SIDES[1]];
            c2 |= 1 << BIT_COUNT[way & CELL_CORNER_SIDES[2]];
            c3 |= 1 << BIT_COUNT[way & CELL_CORNER_SIDES[3]];
        }
        narrowCorner(at, c0);
        narrowCorner(at + 1, c1);
        narrowCorner(at + 2, c2);
        narrowCorner(at + 3, c3);
    }

    /** Works out what a post allows: the ways that hedge none of its sides, or two, and agree with what is known. */
    function checkPost(post: number): void {
        const at = post * 4;
        const ownWays = EVEN_WAYS & findWaysOfSides(postSides, at);
        if (reasoning === 'counting') {
            settleWays(postSides, at, ownWays);
            return;
        }
        let ways = ownWays;
        for (let i = 0; i < 4; i++) {
            const corner = postCorners[at + i];
            if (corner >= 0) ways &= POST_CORNER_WAYS[i * 8 + cornerCounts[corner]];
        }
        if (!settleWays(postSides, at, ways)) return;
        // Only what the post shows on its own is told on, unless corners are passed on as far as they go
        const told = reasoning === 'chains' ? ways : ownWays;
        let c0 = 0, c1 = 0, c2 = 0, c3 = 0;
        for (let left = told; left !== 0; left &= left - 1) {
            const way = 31 - Math.clz32(left & -left);
            c0 |= 1 << BIT_COUNT[way & POST_CORNER_SIDES[0]];
            c1 |= 1 << BIT_COUNT[way & POST_CORNER_SIDES[1]];
            c2 |= 1 << BIT_COUNT[way & POST_CORNER_SIDES[2]];
            c3 |= 1 << BIT_COUNT[way & POST_CORNER_SIDES[3]];
        }
        if (postCorners[at] >= 0) narrowCorner(postCorners[at], c0);
        if (postCorners[at + 1] >= 0) narrowCorner(postCorners[at + 1], c1);
        if (postCorners[at + 2] >= 0) narrowCorner(postCorners[at + 2], c2);
        if (postCorners[at + 3] >= 0) narrowCorner(postCorners[at + 3], c3);
    }

    /** Settles the sides that all of `ways` agree on, or breaks the puzzle if there are no ways. Returns whether there were. */
    function settleWays(list: Readonly<Int32Array>, at: number, ways: number): boolean {
        if (ways === 0) {
            isBroken = true;
            return false;
        }
        settleSides(list, at, ways);
        return true;
    }

    /** The ways that agree with what is known of the four sides from `list` at `at`. A side past the border is never hedged. */
    function findWaysOfSides(list: Readonly<Int32Array>, at: number): number {
        let hedged = 0;
        let crossed = 0;
        for (let i = 0; i < 4; i++) {
            const side = list[at + i];
            const state = side < 0 ? CROSS : sides[side];
            if (state === HEDGE) hedged |= 1 << i;
            else if (state === CROSS) crossed |= 1 << i;
        }
        return WAYS_FENCING[hedged] & WAYS_CROSSING[crossed];
    }

    /** Settles the sides from `list` at `at` that every way in `ways` hedges, or none does. */
    function settleSides(list: Readonly<Int32Array>, at: number, ways: number): void {
        let anyHedge = 0;
        let allHedge = 15;
        for (let left = ways; left !== 0; left &= left - 1) {
            const way = 31 - Math.clz32(left & -left);
            anyHedge |= way;
            allHedge &= way;
        }
        for (let i = 0; i < 4 && !isBroken; i++) {
            const side = list[at + i];
            if (side < 0 || sides[side] !== UNKNOWN) continue;
            if ((allHedge & (1 << i)) !== 0) setSide(side, HEDGE);
            else if ((anyHedge & (1 << i)) === 0) setSide(side, CROSS);
        }
    }

    /** Keeps only the counts in `counts` at `corner`, and checks again the square and the post it is at, if it changed. */
    function narrowCorner(corner: number, counts: number): void {
        const narrowed = cornerCounts[corner] & counts;
        if (narrowed === cornerCounts[corner]) return;
        cornerCounts[corner] = narrowed;
        if (narrowed === 0) {
            isBroken = true;
            return;
        }
        const cell = corner >> 2;
        if (clues[cell] >= 0) enqueue(cell);
        enqueue(cellCount + cornerPost[corner]);
    }

    /** Settles `side`, and checks again the squares and posts it touches. A hedge that closes a loop too soon breaks the rules. */
    function setSide(side: number, state: number): void {
        if (sides[side] === state) return;
        if (sides[side] !== UNKNOWN) {
            isBroken = true;
            return;
        }
        sides[side] = state;
        unknownCount--;
        const a = sidePostA[side];
        const b = sidePostB[side];
        enqueue(cellCount + a);
        enqueue(cellCount + b);
        if (sideCellA[side] >= 0 && clues[sideCellA[side]] >= 0) enqueue(sideCellA[side]);
        if (sideCellB[side] >= 0 && clues[sideCellB[side]] >= 0) enqueue(sideCellB[side]);
        if (state !== HEDGE) return;

        hedgeCount++;
        postHedges[a]++;
        postHedges[b]++;
        const rootA = findPiece(a);
        const rootB = findPiece(b);
        if (rootA !== rootB) {
            piece[rootA] = rootB;
            pieceHedges[rootB] += pieceHedges[rootA] + 1;
            return;
        }
        // The hedge closed a loop. That is only right if it is the whole hedge, and meets every clue
        pieceHedges[rootA]++;
        if (pieceHedges[rootA] !== hedgeCount || !areCluesMet(-1)) {
            isBroken = true;
            return;
        }
        for (let other = 0; other < sideCount; other++) {
            if (sides[other] === UNKNOWN) {
                sides[other] = CROSS;
                unknownCount--;
            }
        }
        clearQueue();
    }

    /**
     * Crosses out each side that would join the two ends of a piece of
     * hedge, and close a loop too soon. Returns whether it crossed any out.
     */
    function closeNoLoops(): boolean {
        let changed = false;
        for (let post = 0; post < postCount && !isBroken && unknownCount > 0; post++) {
            if (postHedges[post] !== 1) continue;
            for (let i = 0; i < 4; i++) {
                const side = postSides[post * 4 + i];
                if (side < 0 || sides[side] !== UNKNOWN) continue;
                const other = sidePostA[side] === post ? sidePostB[side] : sidePostA[side];
                if (postHedges[other] !== 1) continue;
                const root = findPiece(post);
                if (root !== findPiece(other)) continue;
                // A side that would close the one loop, with every clue met, might be the last side, or the hedge might
                // run on through squares without clues, so it stays unknown
                if (pieceHedges[root] === hedgeCount && areCluesMet(side)) continue;
                setSide(side, CROSS);
                changed = true;
                break;
            }
        }
        return changed;
    }

    /** Whether every clue is met by the hedges as they stand, counting `extra` as hedged too, if it isn't -1. */
    function areCluesMet(extra: number): boolean {
        for (let cell = 0; cell < cellCount; cell++) {
            if (clues[cell] < 0) continue;
            let count = 0;
            for (let i = 0; i < 4; i++) {
                const side = cellSides[cell * 4 + i];
                if (sides[side] === HEDGE || side === extra) count++;
            }
            if (count !== clues[cell]) return false;
        }
        return true;
    }

    function findPiece(post: number): number {
        let root = post;
        while (piece[root] !== root) root = piece[root];
        while (piece[post] !== root) {
            const next = piece[post];
            piece[post] = root;
            post = next;
        }
        return root;
    }

    function enqueue(item: number): void {
        if (isQueued[item] === 1) return;
        isQueued[item] = 1;
        const at = queueHead + queueLength;
        queue[at >= queue.length ? at - queue.length : at] = item;
        queueLength++;
    }

    function clearQueue(): void {
        isQueued.fill(0);
        queueHead = 0;
        queueLength = 0;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many sides are in each set of four, as a number from 0 to 15. */
const BIT_COUNT: readonly number[] = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/** A corner that allows any count of hedged sides: none (bit 0), one (bit 1) or both (bit 2). */
const ANY_COUNT = 0b111;

/**
 * A square's corners, clockwise from its top left: the sides of the square
 * that meet at each, as bits of its sides above (1), right (2), below (4) and
 * left (8). And where each corner's post is, from the square's top left.
 */
const CELL_CORNER_SIDES: readonly number[] = [0b1001, 0b0011, 0b0110, 0b1100];
const CORNER_ROW: readonly number[] = [0, 0, 1, 1];
const CORNER_COL: readonly number[] = [0, 1, 1, 0];

/**
 * A post's corners, clockwise from the square to its upper right: the sides
 * of the post that meet at each, as bits of its sides up (1), right (2),
 * down (4) and left (8). And the place among them of each corner of a
 * square: a square's top left corner is the corner to its post's lower
 * right, and so on.
 */
const POST_CORNER_SIDES: readonly number[] = [0b0011, 0b0110, 0b1100, 0b1001];
const CORNER_PLACE_AT_POST: readonly number[] = [1, 2, 3, 0];

/** Returns the set of ways, of the 16, that `keep` keeps, as bits of a number. */
function listWays(keep: (way: number) => boolean): number {
    let ways = 0;
    for (let way = 0; way < 16; way++) if (keep(way)) ways |= 1 << way;
    return ways;
}

/** The ways with each count of sides hedged, from 0 to 4, and the ways with none or two, as a post needs. */
const WAYS_WITH_COUNT: readonly number[] = [0, 1, 2, 3, 4].map((count) => listWays((way) => BIT_COUNT[way] === count));
const EVEN_WAYS = WAYS_WITH_COUNT[0] | WAYS_WITH_COUNT[2];

/** The ways that hedge every side in a set of four, and the ways that hedge none of them, for each set. */
const WAYS_FENCING: readonly number[] = Array.from({ length: 16 }, (_, set) => listWays((way) => (way & set) === set));
const WAYS_CROSSING: readonly number[] = Array.from({ length: 16 }, (_, set) => listWays((way) => (way & set) === 0));

/** The ways that a corner allows, at `corner * 8 + counts`, for a square's corners and for a post's. */
const CELL_CORNER_WAYS: readonly number[] = Array.from({ length: 32 }, (_, i) => listWays((way) => (((i & 7) >> BIT_COUNT[way & CELL_CORNER_SIDES[i >> 3]]) & 1) === 1));
const POST_CORNER_WAYS: readonly number[] = Array.from({ length: 32 }, (_, i) => listWays((way) => (((i & 7) >> BIT_COUNT[way & POST_CORNER_SIDES[i >> 3]]) & 1) === 1));
