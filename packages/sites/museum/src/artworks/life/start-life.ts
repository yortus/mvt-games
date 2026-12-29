import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { LIFE } from './life';
import { createLifeModel, LIFE_STARTS } from './models';
import { LifeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the Game of Life, from squares scattered by `random`. */
export function startLife({ random }: ArtworkOptions): ArtworkSession {
    const model = createLifeModel({ random, columns: COLUMNS, rows: Math.round((COLUMNS * LIFE.height) / LIFE.width) });
    return {
        view: LifeView({ model, width: LIFE.width, height: LIFE.height }),
        controls: [
            {
                kind: 'choice', label: 'Start from', options: LIFE_STARTS,
                index: () => model.startIndex,
                onIndexChanged: (index) => { model.startIndex = index; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 30,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Start again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 240;
