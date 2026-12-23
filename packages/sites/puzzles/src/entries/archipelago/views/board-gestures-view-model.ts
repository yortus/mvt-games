import type { SeaChart } from '../models';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * The presses, drags and taps on the sea, as the links they go along.
 * Positions are in squares, across and down from the sea's top left
 * corner. Each place is a square, so an island is at the middle of its
 * square.
 *
 * - **A drag** that starts on an island goes along a link once it is past
 *   the middle of it, toward the island at its other end, and keeps close
 *   to its line. Then it goes on from that island. It doesn't go straight
 *   back along the link it came by.
 * - **A tap** on the water is on the link it is nearest, if it is close to
 *   one, between its islands.
 *
 * It reports only the links. What a drag or a tap does to them is its
 * caller's to say.
 */
export interface BoardGesturesViewModel {
    /** The island the drag is at, or -1 if there is no drag. */
    readonly island: number;
    /** Starts a drag at (`x`, `y`), if it is on an island. Returns whether it is. */
    press: (x: number, y: number) => boolean;
    /** Moves the drag to (`x`, `y`). */
    move: (x: number, y: number) => void;
    /** Ends the drag, as the pointer lets go. */
    release: () => void;
    /** Ends the drag, as the pointer was taken away, or a second finger landed. */
    cancel: () => void;
    /** A tap at (`x`, `y`), on the water. */
    tap: (x: number, y: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BoardGesturesViewModelOptions {
    readonly chart: SeaChart;
    /** The player dragged along `link`, from one of its islands toward the other. */
    readonly onDraggedAlong: (link: number) => void;
    /** The player let go, or the drag was cancelled, after a step or more. */
    readonly onDragFinished: () => void;
    /** The player tapped `link`, between its islands. */
    readonly onLinkTapped: (link: number) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the gestures on `chart`, with no drag. */
export function createBoardGesturesViewModel(options: BoardGesturesViewModelOptions): BoardGesturesViewModel {
    const { chart, onDraggedAlong, onDragFinished, onLinkTapped } = options;
    const { cols, islandCount, islandPlaces, linkCount, linkIslandA, linkIslandB, linkIsAcross, islandLinks } = chart;
    let island = -1;
    let cameBy = -1;
    let steps = 0;

    return {
        get island() { return island; },
        press(x, y) {
            island = findIslandNear(x, y);
            cameBy = -1;
            steps = 0;
            return island >= 0;
        },
        move(x, y) {
            // A quick drag may pass several islands between two moves
            for (let step = 0; island >= 0 && step < islandCount; step++) {
                const link = findLinkTaken(x, y);
                if (link < 0) return;
                onDraggedAlong(link);
                steps++;
                cameBy = link;
                island = linkIslandA[link] === island ? linkIslandB[link] : linkIslandA[link];
            }
        },
        release() {
            finish();
        },
        cancel() {
            finish();
        },
        tap(x, y) {
            const link = findLinkNear(x, y);
            if (link >= 0) onLinkTapped(link);
        },
    };

    function finish(): void {
        if (island >= 0 && steps > 0) onDragFinished();
        island = -1;
        cameBy = -1;
        steps = 0;
    }

    /** The island within reach of (`x`, `y`), or -1. */
    function findIslandNear(x: number, y: number): number {
        const col = Math.floor(x);
        const row = Math.floor(y);
        if (col < 0 || row < 0 || col >= cols || row >= chart.rows) return -1;
        const found = chart.islandAt[row * cols + col];
        if (found < 0) return -1;
        return Math.hypot(x - col - 0.5, y - row - 0.5) <= ISLAND_REACH ? found : -1;
    }

    /** The link from the drag's island that (`x`, `y`) is past the middle of, and close to the line of, or -1. */
    function findLinkTaken(x: number, y: number): number {
        for (let i = 0; i < 4; i++) {
            const link = islandLinks[island * 4 + i];
            if (link < 0 || link === cameBy) continue;
            const other = linkIslandA[link] === island ? linkIslandB[link] : linkIslandA[link];
            const fromX = toX(island);
            const fromY = toY(island);
            const isAcross = linkIsAcross[link] === 1;
            const along = isAcross ? (x - fromX) / (toX(other) - fromX) : (y - fromY) / (toY(other) - fromY);
            const off = isAcross ? Math.abs(y - fromY) : Math.abs(x - fromX);
            if (along >= 0.5 && off <= DRAG_REACH) return link;
        }
        return -1;
    }

    /** The link nearest (`x`, `y`), if it is close to its line, between its islands, or -1. */
    function findLinkNear(x: number, y: number): number {
        let nearest = -1;
        let nearestOff = TAP_REACH;
        for (let link = 0; link < linkCount; link++) {
            const a = linkIslandA[link];
            const b = linkIslandB[link];
            const isAcross = linkIsAcross[link] === 1;
            const along = isAcross ? x : y;
            const start = isAcross ? toX(a) : toY(a);
            const end = isAcross ? toX(b) : toY(b);
            const off = isAcross ? Math.abs(y - toY(a)) : Math.abs(x - toX(a));
            if (along <= start || along >= end || off > nearestOff) continue;
            nearest = link;
            nearestOff = off;
        }
        return nearest;
    }

    function toX(at: number): number {
        return (islandPlaces[at] % cols) + 0.5;
    }

    function toY(at: number): number {
        return Math.floor(islandPlaces[at] / cols) + 0.5;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How near an island's middle a press must be to start a drag from it, in squares. */
const ISLAND_REACH = 0.45;

/** How near a link's line a drag must keep to go along it, and a tap must be to change it, in squares. */
const DRAG_REACH = 0.5;
const TAP_REACH = 0.35;
