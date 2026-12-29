import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { DRIPS } from './drips';
import { createDripsModel } from './models';
import { DripsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the canvas, with two of its paints already poured. */
export function startDrips({ random }: ArtworkOptions): ArtworkSession {
    const model = createDripsModel({ random, width: DRIPS.width / DRIPS.height });
    return {
        view: DripsView({ model, width: DRIPS.width, height: DRIPS.height }),
        controls: [
            {
                kind: 'slider', label: 'Size of hole', min: 0.5, max: 2,
                value: () => model.holeSize,
                onValueChanged: (value) => { model.holeSize = value; },
            },
            { kind: 'button', label: 'New canvas', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
