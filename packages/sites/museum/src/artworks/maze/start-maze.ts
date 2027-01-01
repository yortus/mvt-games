import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { MAZE } from './maze';
import { createMazeModel, MAZE_SHAPES } from './models';
import { MazeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts a maze, part grown. */
export function startMaze({ random }: ArtworkOptions): ArtworkSession {
    const model = createMazeModel({ random, columns: CELLS, rows: CELLS });
    return {
        view: MazeView({ model, width: MAZE.width, height: MAZE.height }),
        controls: [
            {
                kind: 'choice', label: 'Shape', options: MAZE_SHAPES,
                index: () => model.shapeIndex,
                onIndexChanged: (index) => { model.shapeIndex = index; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 3,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Another maze', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CELLS = 30;
