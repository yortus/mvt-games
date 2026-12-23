import type { Container } from 'pixi.js';
import { EXAMPLE_SIZE } from '../../../shared';
import { HEDGE, type HedgerowPuzzle, type SideMark } from '../models';
import { BoardView } from './board-view';
import { createCameraViewModel } from './camera-view-model';
import { BOARD_MARGIN, MOST_SQUARE_SIZE } from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ExampleHedgerowViewBindings {
    /** The field shown, hedged, read once. */
    example: HedgerowPuzzle;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A small field, hedged, for the card that says how to play: the board, fitted to the card's example, with its hedge and clues. */
export function ExampleHedgerowView(bindings: ExampleHedgerowViewBindings): Container {
    const { example } = bindings;
    const camera = createCameraViewModel({ width: EXAMPLE_SIZE, height: EXAMPLE_SIZE, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    camera.fit(example.grid.rows, example.grid.cols);
    const markAt = (side: number): SideMark => (example.solution[side] === HEDGE ? 'hedge' : 'unknown');
    return BoardView({
        puzzle: () => example,
        width: EXAMPLE_SIZE,
        height: EXAMPLE_SIZE,
        camera,
        markAt,
        isClashAt: () => false,
        isWrongLoopAt: () => false,
        clueStateAt: () => 'open',
        isInsideAt: () => false,
        isSolved: () => true,
        changes: () => 0,
        puzzlesOpened: () => 0,
    });
}
