import type { ArtworkSession } from '../artwork';
import { FOOTSTEPS } from './footsteps';
import { createFootstepsModel } from './models';
import { FootstepsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the bars on their way across the stripes. */
export function startFootsteps(): ArtworkSession {
    const model = createFootstepsModel();
    return {
        view: FootstepsView({ model, size: FOOTSTEPS.width }),
        controls: [
            {
                kind: 'slider', label: 'Stripes', min: 0, max: 1,
                value: () => model.contrast,
                onValueChanged: (value) => { model.contrast = value; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 2,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
        ],
        update: model.update,
    };
}
