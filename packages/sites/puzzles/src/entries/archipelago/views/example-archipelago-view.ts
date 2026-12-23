import type { Container } from 'pixi.js';
import { EXAMPLE_SIZE } from '../../../shared';
import type { ArchipelagoPuzzle } from '../models';
import { BoardView } from './board-view';
import { createCameraViewModel } from './camera-view-model';
import { BOARD_MARGIN, MOST_SQUARE_SIZE } from './view-constants';

// ---------------------------------------------------------------------------
// Bindings
// ---------------------------------------------------------------------------

export interface ExampleArchipelagoViewBindings {
    /** The sea shown, bridged, read once. */
    example: ArchipelagoPuzzle;
}

// ---------------------------------------------------------------------------
// View
// ---------------------------------------------------------------------------

/** A small sea, bridged, for the card that says how to play: the board, fitted to the card's example, with its bridges and numbers. */
export function ExampleArchipelagoView(bindings: ExampleArchipelagoViewBindings): Container {
    const { example } = bindings;
    const camera = createCameraViewModel({ width: EXAMPLE_SIZE, height: EXAMPLE_SIZE, margin: BOARD_MARGIN, mostZoom: MOST_SQUARE_SIZE });
    camera.fit(example.chart.rows, example.chart.cols);
    return BoardView({
        puzzle: () => example,
        width: EXAMPLE_SIZE,
        height: EXAMPLE_SIZE,
        camera,
        bridgesAt: (link) => example.solution[link],
        isCrossingAt: () => false,
        isCutOffAt: () => false,
        islandStateAt: () => 'open',
        isSolved: () => true,
        changes: () => 0,
        puzzlesOpened: () => 0,
    });
}
