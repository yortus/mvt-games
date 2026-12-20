import type { Container } from 'pixi.js';
import { EXAMPLE_SIZE } from '../../../shared';
import { FENCE, type PaddockPuzzle, type SideMark } from '../models';
import { BoardView } from './board-view';
import { createCameraViewModel } from './camera-view-model';
import { BOARD_MARGIN, MOST_SQUARE_SIZE } from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ExamplePaddockViewBindings {
    /** The paddock shown, fenced, read once. */
    example: PaddockPuzzle;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A small paddock, fenced, for the card that says how to play: the board, fitted to the card's example, with its fence and clues. */
export function ExamplePaddockView(bindings: ExamplePaddockViewBindings): Container {
    const { example } = bindings;
    const camera = createCameraViewModel({ width: EXAMPLE_SIZE, height: EXAMPLE_SIZE, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    camera.fit(example.grid.rows, example.grid.cols);
    const markAt = (side: number): SideMark => (example.solution[side] === FENCE ? 'fence' : 'unknown');
    return BoardView({
        puzzle: () => example,
        width: EXAMPLE_SIZE,
        height: EXAMPLE_SIZE,
        camera,
        markAt,
        isClashAt: () => false,
        isWrongLoopAt: () => false,
        clueStateAt: () => 'open',
        isSolved: () => true,
        changes: () => 0,
        puzzlesOpened: () => 0,
    });
}
