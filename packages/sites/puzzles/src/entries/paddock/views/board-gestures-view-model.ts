import { createGridGesturesViewModel, type GridGesturesViewModel } from '@mvtjs/game-kit/input';
import type { PaddockGrid, SideMark } from '../models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a drag over the paddock draws: fence, along the lines between posts, or crosses, across sides from square to square. */
export type DrawnMark = Exclude<SideMark, 'unknown'>;

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BoardGesturesViewModelOptions {
    readonly grid: PaddockGrid;
    /** The player dragged over `side`: along it, for fence, or across it, for a cross. */
    readonly onDraggedOver: (side: number, mark: DrawnMark) => void;
    /** The player let go, or the drag was cancelled, after dragging over a side or more. */
    readonly onDragFinished: () => void;
    /** The player tapped `side`, the side nearest the tap. */
    readonly onSideTapped: (side: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the taps and drags on the paddock, as the sides they go over.
 * Where a drag starts says what it draws: nearer a post than the middle of
 * any square, fence, and nearer the middle of a square, crosses.
 *
 * - **Fence** follows the posts a drag passes near. Each step along a line,
 *   from a post to the next, runs along the side there.
 * - **Crosses** follow the squares a drag passes through the middle of. Each
 *   step from a square to the next crosses the side between them.
 * - **A tap** is on the side nearest it, unless it is nearer the middle of a
 *   square than any side.
 *
 * It reports only the sides. Whether a drag draws on them or rubs them out
 * is the stroke's to say. Positions are in squares, across and down from the
 * paddock's top left post. The gestures number squares and posts row by row,
 * as the grid does.
 */
export function createBoardGesturesViewModel(options: BoardGesturesViewModelOptions): GridGesturesViewModel {
    const { grid, onDraggedOver, onDragFinished, onSideTapped } = options;
    const { rows, cols, acrossCount } = grid;
    const gestures = createGridGesturesViewModel({
        rows,
        cols,
        lattice: 'nearest',
        steps: 'four-way',
        cellReach: CELL_REACH,
        cornerReach: CORNER_REACH,
        onStepped(from, to) {
            const isFence = gestures.lattice === 'corners';
            const side = isFence ? grid.sideAlong(from, to) : grid.sideBetween(from, to);
            if (side >= 0) onDraggedOver(side, isFence ? 'fence' : 'cross');
        },
        onTapped(_place, x, y) {
            const side = findSideNear(x, y);
            if (side >= 0) onSideTapped(side);
        },
        onDragFinished,
        onDragCancelled: onDragFinished,
    });
    return gestures;

    /** The side nearest (`x`, `y`), or -1 if the point is nearer the middle of a square, or off the paddock. */
    function findSideNear(x: number, y: number): number {
        const row = Math.round(y);
        const col = Math.round(x);
        // How far the point is from the nearest line across, and the nearest line down
        const acrossGap = Math.abs(y - row);
        const downGap = Math.abs(x - col);
        if (Math.min(acrossGap, downGap) > TAP_REACH) return -1;
        if (acrossGap <= downGap) {
            const across = Math.floor(x);
            return row >= 0 && row <= rows && across >= 0 && across < cols ? row * cols + across : -1;
        }
        const down = Math.floor(y);
        return col >= 0 && col <= cols && down >= 0 && down < rows ? acrossCount + down * (cols + 1) + col : -1;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How near a square's middle a drag must pass to step into it, and how near a post, in squares, across and down. */
const CELL_REACH = 0.4;
const CORNER_REACH = 0.32;

/** How near a side a tap must be to change it, in squares, so a tap in the middle of a square changes nothing. */
const TAP_REACH = 0.35;
