import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSpiralsModel, FEWEST_KINDS } from './models';
import { SPIRALS } from './spirals';
import { SpiralsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the game, with its first spirals turning. */
export function startSpirals({ random }: ArtworkOptions): ArtworkSession {
    const model = createSpiralsModel({ random, columns: COLUMNS, rows: Math.round((COLUMNS * SPIRALS.height) / SPIRALS.width) });
    return {
        view: SpiralsView({ model, width: SPIRALS.width, height: SPIRALS.height }),
        controls: [
            {
                kind: 'choice', label: 'Number of kinds', options: ['Three', 'Four'],
                index: () => model.kindCount - FEWEST_KINDS,
                onIndexChanged: (index) => { model.kindCount = FEWEST_KINDS + index; },
            },
            {
                kind: 'slider', label: 'Speed', min: 2, max: 30,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Mix again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 170;
