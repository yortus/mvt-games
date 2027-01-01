import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FLOCK } from './flock';
import { createFlockModel } from './models';
import { FlockView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the flock, already in the air. */
export function startFlock({ random }: ArtworkOptions): ArtworkSession {
    const model = createFlockModel({ random, skyWidth: FLOCK.width / FLOCK.height });
    return {
        view: FlockView({ model, width: FLOCK.width, height: FLOCK.height }),
        controls: [
            {
                kind: 'slider', label: 'Closeness', min: 0, max: 1,
                value: () => model.closeness,
                onValueChanged: (value) => { model.closeness = value; },
            },
            {
                kind: 'slider', label: 'Restlessness', min: 0, max: 1,
                value: () => model.restlessness,
                onValueChanged: (value) => { model.restlessness = value; },
            },
        ],
        update: model.update,
    };
}
