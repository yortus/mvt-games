// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The shape of a field's puzzle: its squares, the posts at their corners,
 * and the sides between posts, where a hedge may run. Every array is made
 * once, so a solver or a view can read them as often as it likes.
 *
 * Squares are numbered row by row from the top left, and so are posts,
 * `cols + 1` to a row. The sides that run across come first, row by row,
 * then the sides that run down, row by row. The border's sides are sides
 * like any other, since the hedge may run along the edge of the grid.
 */
export interface HedgerowGrid {
    readonly rows: number;
    readonly cols: number;
    readonly cellCount: number;
    readonly postCount: number;
    readonly sideCount: number;
    /** How many sides run across. The sides that run down follow them. */
    readonly acrossCount: number;
    /** Each square's four sides, at `cell * 4`: above, right, below and left. */
    readonly cellSides: Readonly<Int32Array>;
    /** Each post's four sides, at `post * 4`: up, right, down and left, or -1 past the border. */
    readonly postSides: Readonly<Int32Array>;
    /** The posts at each end of a side: the left or upper one, and the right or lower one. */
    readonly sidePostA: Readonly<Int32Array>;
    readonly sidePostB: Readonly<Int32Array>;
    /** The squares either side of a side: the one above or to the left, and the one below or to the right, or -1 past the border. */
    readonly sideCellA: Readonly<Int32Array>;
    readonly sideCellB: Readonly<Int32Array>;
    /** Whether `side` runs across, from a post to the one on its right. */
    readonly isAcross: (side: number) => boolean;
    /** The side between two posts next to each other, or -1 if they aren't. */
    readonly sideAlong: (post: number, other: number) => number;
    /** The side between two squares next to each other, or -1 if they aren't. */
    readonly sideBetween: (cell: number, other: number) => number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface HedgerowGridOptions {
    /** The grid's size, in squares. Each is at least 2. */
    readonly rows: number;
    readonly cols: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the grid of a puzzle `rows` squares high and `cols` squares wide. */
export function createHedgerowGrid(options: HedgerowGridOptions): HedgerowGrid {
    const { rows, cols } = options;
    const cellCount = rows * cols;
    const postCols = cols + 1;
    const postCount = (rows + 1) * postCols;
    const acrossCount = (rows + 1) * cols;
    const sideCount = acrossCount + rows * postCols;

    const sidePostA = new Int32Array(sideCount);
    const sidePostB = new Int32Array(sideCount);
    const sideCellA = new Int32Array(sideCount).fill(-1);
    const sideCellB = new Int32Array(sideCount).fill(-1);
    const postSides = new Int32Array(postCount * 4).fill(-1);
    const cellSides = new Int32Array(cellCount * 4);

    for (let row = 0; row <= rows; row++) {
        for (let col = 0; col < cols; col++) {
            const side = row * cols + col;
            const post = row * postCols + col;
            sidePostA[side] = post;
            sidePostB[side] = post + 1;
            postSides[post * 4 + RIGHT] = side;
            postSides[(post + 1) * 4 + LEFT] = side;
            if (row > 0) {
                sideCellA[side] = (row - 1) * cols + col;
                cellSides[((row - 1) * cols + col) * 4 + BELOW] = side;
            }
            if (row < rows) {
                sideCellB[side] = row * cols + col;
                cellSides[(row * cols + col) * 4 + ABOVE] = side;
            }
        }
    }
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col <= cols; col++) {
            const side = acrossCount + row * postCols + col;
            const post = row * postCols + col;
            sidePostA[side] = post;
            sidePostB[side] = post + postCols;
            postSides[post * 4 + DOWN] = side;
            postSides[(post + postCols) * 4 + UP] = side;
            if (col > 0) {
                sideCellA[side] = row * cols + col - 1;
                cellSides[(row * cols + col - 1) * 4 + RIGHT] = side;
            }
            if (col < cols) {
                sideCellB[side] = row * cols + col;
                cellSides[(row * cols + col) * 4 + LEFT] = side;
            }
        }
    }

    return {
        rows,
        cols,
        cellCount,
        postCount,
        sideCount,
        acrossCount,
        cellSides,
        postSides,
        sidePostA,
        sidePostB,
        sideCellA,
        sideCellB,
        isAcross: (side) => side < acrossCount,
        sideAlong(post, other) {
            for (let i = 0; i < 4; i++) {
                const side = postSides[post * 4 + i];
                if (side >= 0 && (sidePostA[side] === other || sidePostB[side] === other)) return side;
            }
            return -1;
        },
        sideBetween(cell, other) {
            if (cell < 0 || other < 0) return -1;
            for (let i = 0; i < 4; i++) {
                const side = cellSides[cell * 4 + i];
                if (sideCellA[side] === other || sideCellB[side] === other) return side;
            }
            return -1;
        },
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A square's sides, and a post's, in the order of `cellSides` and `postSides`. Up and above are the same, as are down and below. */
const ABOVE = 0;
const UP = 0;
const RIGHT = 1;
const BELOW = 2;
const DOWN = 2;
const LEFT = 3;
