import type { BoardPhase, CactusCell, CactusKind } from './common';
import { ALL_CACTUS_KINDS, EMPTY_CELL, createCell } from './common';
import { GRID_ROWS, GRID_COLS, CACTUS_KIND_COUNT } from '../data';
import type { Random } from '@mvtjs/site-kit/random';
import type { DeepReadonly } from '@mvtjs/utils';
import {
    SWAP_DURATION_MS,
    MATCH_PHASE_DURATION_MS,
    FALL_SPEED,
    POINTS_PER_CACTUS,
    CASCADE_MULTIPLIER,
} from './model-constants';
import {
    findMatches,
    fillCellsNoMatches,
    compactColumns,
    countEmptyTop,
    hasAvailableMove,
    wouldMatchAfterSwap,
} from './grid-helpers';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface BoardModel {
    readonly rowCount: number;
    readonly colCount: number;
    readonly phase: BoardPhase;
    /** 2D row-major grid: `cells[row][col]`. */
    readonly cells: DeepReadonly<CactusCell[][]>;
    readonly score: number;
    /** Current cascade depth (0 when idle, 1 for first match, 2+ for cascades). */
    readonly cascadeStep: number;
    /** Cells currently being matched/removed. Empty outside 'matching' phase. */
    readonly matchedCells: readonly CactusCell[];
    /** Linear 0-1 progress through the match phase. 0 outside 'matching' phase. */
    readonly matchProgress: number;
    /** Duration of the match phase in ms. */
    readonly matchDurationMs: number;
    /** First cell in a swap/reverse. Undefined outside swap/reverse phases. */
    readonly swapCell1: CactusCell | undefined;
    /** Second cell in a swap/reverse. Undefined outside swap/reverse phases. */
    readonly swapCell2: CactusCell | undefined;
    /** Linear 0-1 progress through swap/reverse phase. 0 outside those phases. */
    readonly swapProgress: number;
    /**
     * Whether the swap now under way makes a line, so that it stands rather
     * than being undone. False outside the 'swapping' phase.
     */
    readonly isSwapMatching: boolean;
    /** Linear 0-1 progress through settling phase. 0 outside 'settling' phase. */
    readonly settleProgress: number;
    /**
     * Per-cell origin row before settling: `settleOriginRows[row][col]`.
     * NaN when the cell is stationary. Meaningful only during 'settling' phase.
     */
    readonly settleOriginRows: DeepReadonly<number[][]>;
    /** Whether two cells could be swapped now: they are next to each other, across or down, both hold a cactus, and the board is idle. */
    canSwap: (cell1: CactusCell, cell2: CactusCell) => boolean;
    /** Attempt to swap two cells. Returns true if accepted (cells adjacent, occupied, board idle). */
    trySwap: (cell1: CactusCell, cell2: CactusCell) => boolean;
    /** True when the board has settled and no valid moves remain. */
    readonly isGameOver: boolean;
    update: (deltaMs: number) => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BoardModelOptions {
    readonly rowCount?: number;
    readonly colCount?: number;
    /** Which cactus fills each cell, at the start and as the board refills. */
    readonly random: Random;
    /**
     * The cactii to start with, as `startKinds[row][col]`, such as a saved
     * board's. It must fill the grid and hold no line. Without it, the board
     * starts with random cactii.
     */
    readonly startKinds?: DeepReadonly<CactusKind[][]>;
    /** The score to start with, such as a saved board's. Defaults to 0. */
    readonly startScore?: number;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createBoardModel(options: BoardModelOptions): BoardModel {
    const rowCount = options.rowCount ?? GRID_ROWS;
    const colCount = options.colCount ?? GRID_COLS;
    const { random } = options;

    // 2D row-major grid: cells[row][col].
    const cells: CactusCell[][] = [];
    for (let r = 0; r < rowCount; r++) {
        cells[r] = new Array(colCount).fill(EMPTY_CELL);
    }

    // Parallel 2D array: origin row before settling (NaN = stationary).
    const settleOriginRows: number[][] = [];
    for (let r = 0; r < rowCount; r++) {
        settleOriginRows[r] = new Array(colCount).fill(NaN);
    }

    let boardPhase: BoardPhase = 'idle';
    let score = options.startScore ?? 0;
    let cascadeStep = 0;
    let currentMatchedCells: CactusCell[] = [];
    let swapCell1: CactusCell | undefined;
    let swapCell2: CactusCell | undefined;
    let isSwapMatching = false;
    let phaseDurationSec = 0;
    let phaseElapsed = 0;
    let isGameOver = false;

    const phaseFinishers: Record<BoardPhase, () => void> = {
        idle: () => {},
        swapping: finishSwap,
        reversing: finishReverse,
        matching: finishMatching,
        settling: finishSettling,
    };

    const { startKinds } = options;
    if (startKinds === undefined) {
        fillCellsNoMatches(cells, rowCount, colCount, randomKind);
    }
    else {
        for (let r = 0; r < rowCount; r++) {
            for (let c = 0; c < colCount; c++) cells[r][c] = createCell(startKinds[r][c], r, c);
        }
    }

    // ---- Public record -----------------------------------------------------

    const model: BoardModel = {
        get rowCount() { return rowCount; },
        get colCount() { return colCount; },
        get phase() { return boardPhase; },
        get cells() { return cells; },
        get score() { return score; },
        get cascadeStep() { return cascadeStep; },
        get matchedCells() { return currentMatchedCells; },
        get matchProgress() {
            if (boardPhase !== 'matching' || phaseDurationSec <= 0) return 0;
            return Math.min(1, phaseElapsed / phaseDurationSec);
        },
        get matchDurationMs() { return MATCH_PHASE_DURATION_MS; },
        get swapCell1() { return swapCell1; },
        get swapCell2() { return swapCell2; },
        get isSwapMatching() { return isSwapMatching; },
        get swapProgress() {
            if (boardPhase !== 'swapping' && boardPhase !== 'reversing') return 0;
            if (phaseDurationSec <= 0) return 0;
            return Math.min(1, phaseElapsed / phaseDurationSec);
        },
        get settleProgress() {
            if (boardPhase !== 'settling' || phaseDurationSec <= 0) return 0;
            return Math.min(1, phaseElapsed / phaseDurationSec);
        },
        get settleOriginRows() { return settleOriginRows; },
        get isGameOver() { return isGameOver; },

        canSwap,

        trySwap(cell1: CactusCell, cell2: CactusCell): boolean {
            if (!canSwap(cell1, cell2)) return false;
            beginSwap(cell1, cell2);
            return true;
        },

        update(deltaMs: number): void {
            if (boardPhase === 'idle') return;
            phaseElapsed += deltaMs * 0.001;
            if (phaseElapsed >= phaseDurationSec) {
                phaseFinishers[boardPhase]();
            }
        },
    };

    return model;

    // ---- Swap --------------------------------------------------------------

    function canSwap(cell1: CactusCell, cell2: CactusCell): boolean {
        if (boardPhase !== 'idle') return false;
        if (cell1 === EMPTY_CELL || cell2 === EMPTY_CELL) return false;
        const dr = Math.abs(cell2.row - cell1.row);
        const dc = Math.abs(cell2.col - cell1.col);
        return (dr === 1 && dc === 0) || (dr === 0 && dc === 1);
    }

    function beginSwap(cell1: CactusCell, cell2: CactusCell): void {
        boardPhase = 'swapping';
        swapCell1 = cell1;
        swapCell2 = cell2;
        // Whether the swap makes a line is settled as it starts, even though the board acts on it when the swap ends
        isSwapMatching = wouldMatchAfterSwap(cells, rowCount, colCount, cell1.row, cell1.col, cell2.row, cell2.col);
        cascadeStep = 0;
        phaseElapsed = 0;
        phaseDurationSec = SWAP_DURATION_MS * 0.001;
    }

    function finishSwap(): void {
        const r1 = swapCell1!.row, c1 = swapCell1!.col;
        const r2 = swapCell2!.row, c2 = swapCell2!.col;
        const kind1 = swapCell1!.kind;
        const kind2 = swapCell2!.kind;

        // Commit swap: create new cells with swapped kinds
        cells[r1][c1] = createCell(kind2, r1, c1);
        cells[r2][c2] = createCell(kind1, r2, c2);
        swapCell1 = cells[r1][c1];
        swapCell2 = cells[r2][c2];

        isSwapMatching = false;

        const matches = findMatches(cells, rowCount, colCount);
        if (matches.length > 0) {
            beginMatching(matches);
            return;
        }

        // No match - revert to original kinds
        cells[r1][c1] = createCell(kind1, r1, c1);
        cells[r2][c2] = createCell(kind2, r2, c2);
        swapCell1 = cells[r1][c1];
        swapCell2 = cells[r2][c2];

        boardPhase = 'reversing';
        phaseElapsed = 0;
        phaseDurationSec = SWAP_DURATION_MS * 0.001;
    }

    function finishReverse(): void {
        swapCell1 = undefined;
        swapCell2 = undefined;
        boardPhase = 'idle';
    }

    // ---- Matching ----------------------------------------------------------

    function beginMatching(matchedCells: CactusCell[]): void {
        boardPhase = 'matching';
        cascadeStep++;
        currentMatchedCells = matchedCells;

        const multiplier = Math.pow(CASCADE_MULTIPLIER, cascadeStep - 1);
        score += Math.round(matchedCells.length * POINTS_PER_CACTUS * multiplier);

        phaseElapsed = 0;
        phaseDurationSec = MATCH_PHASE_DURATION_MS * 0.001;
    }

    function finishMatching(): void {
        for (let i = 0; i < currentMatchedCells.length; i++) {
            const cell = currentMatchedCells[i];
            cells[cell.row][cell.col] = EMPTY_CELL;
        }
        currentMatchedCells = [];
        swapCell1 = undefined;
        swapCell2 = undefined;
        beginSettling();
    }

    // ---- Settling (gravity + refill) ---------------------------------------

    function beginSettling(): void {
        boardPhase = 'settling';

        const { sourceRows, didMove } = compactColumns(cells, rowCount, colCount);
        const emptyCounts = countEmptyTop(cells, rowCount, colCount);

        let anyRefill = false;
        for (let c = 0; c < colCount; c++) {
            for (let r = 0; r < emptyCounts[c]; r++) {
                cells[r][c] = createCell(randomKind(), r, c);
                anyRefill = true;
            }
        }

        if (!didMove && !anyRefill) {
            finishSettling();
            return;
        }

        // Stamp settleOriginRows for cells that fell and compute max fall distance
        let maxDist = 0;

        for (let r = 0; r < rowCount; r++) {
            for (let c = 0; c < colCount; c++) {
                const src = sourceRows[r][c];
                if (src < 0) {
                    settleOriginRows[r][c] = NaN;
                    continue;
                }
                settleOriginRows[r][c] = src;
                const dist = r - src;
                if (dist > maxDist) maxDist = dist;
            }
        }

        // New cells from refill get a negative settleOriginRows entry (off-screen origin)
        for (let c = 0; c < colCount; c++) {
            const ec = emptyCounts[c];
            for (let r = 0; r < ec; r++) {
                settleOriginRows[r][c] = r - ec;
                if (ec > maxDist) maxDist = ec;
            }
        }

        phaseElapsed = 0;
        phaseDurationSec = (maxDist / FALL_SPEED) || 0.001;
    }

    function finishSettling(): void {
        // Clear all settleOriginRows
        for (let r = 0; r < rowCount; r++) {
            for (let c = 0; c < colCount; c++) {
                settleOriginRows[r][c] = NaN;
            }
        }

        const matches = findMatches(cells, rowCount, colCount);
        if (matches.length > 0) {
            beginMatching(matches);
        }
        else {
            boardPhase = 'idle';
            if (!hasAvailableMove(cells, rowCount, colCount)) {
                isGameOver = true;
            }
        }
    }

    // ---- Random ------------------------------------------------------------

    function randomKind(): CactusKind {
        return ALL_CACTUS_KINDS[random.nextIndex(CACTUS_KIND_COUNT)];
    }
}
