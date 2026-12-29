import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSandModel } from './models';
import { SAND } from './sand';
import { SandView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the sand, all of it at the top. */
export function startSand({ random }: ArtworkOptions): ArtworkSession {
    const model = createSandModel({ random, columns: COLUMNS, rows: ROWS });
    return {
        view: SandView({ model, width: SAND.width, height: SAND.height }),
        controls: [
            { kind: 'button', label: 'Turn the frame over', onPressed: model.turnOver },
            {
                kind: 'slider', label: 'Damp to dry', min: 0, max: 1,
                value: () => model.dryness,
                onValueChanged: (value) => { model.dryness = value; },
            },
            { kind: 'button', label: 'Start again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 140;
const ROWS = 160;
