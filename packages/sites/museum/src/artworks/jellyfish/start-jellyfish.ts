import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { JELLYFISH } from './jellyfish';
import { createJellyfishModel } from './models';
import { JellyfishView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the jellyfish, each with the size and colour that `random` gives it. */
export function startJellyfish({ random }: ArtworkOptions): ArtworkSession {
    const model = createJellyfishModel({ random, waterWidth: JELLYFISH.width / JELLYFISH.height });
    return {
        view: JellyfishView({ model, width: JELLYFISH.width, height: JELLYFISH.height }),
        controls: [
            {
                kind: 'slider', label: 'Pulse rate', min: 0.3, max: 2.2,
                value: () => model.pulse,
                onValueChanged: (value) => { model.pulse = value; },
            },
            {
                kind: 'slider', label: 'Daylight', min: 0, max: 1,
                value: () => model.daylight,
                onValueChanged: (value) => { model.daylight = value; },
            },
        ],
        update: model.update,
    };
}
