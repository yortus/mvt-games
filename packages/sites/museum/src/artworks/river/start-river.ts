import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createRiverModel } from './models';
import { RIVER } from './river';
import { RiverView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the river, some way into its history. */
export function startRiver({ random }: ArtworkOptions): ArtworkSession {
    const model = createRiverModel({ random, valleyLength: RIVER.width / RIVER.height, riverWidth: RIVER_WIDTH });
    return {
        view: RiverView({ model, riverWidth: RIVER_WIDTH, width: RIVER.width, height: RIVER.height }),
        controls: [
            {
                kind: 'slider', label: 'Speed', min: 0, max: 4,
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

/** How wide the river is, where the valley is 1 deep. */
const RIVER_WIDTH = 0.02;
