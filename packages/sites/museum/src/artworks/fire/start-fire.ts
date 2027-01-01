import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FIRE } from './fire';
import { createFireModel } from './models';
import { FireView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the fire, already burning well. */
export function startFire({ random }: ArtworkOptions): ArtworkSession {
    const model = createFireModel({ random });
    return {
        view: FireView({ model, width: FIRE.width, height: FIRE.height }),
        controls: [
            {
                kind: 'slider', label: 'Wood', min: 0, max: 1,
                value: () => model.fuel,
                onValueChanged: (value) => { model.fuel = value; },
            },
            {
                kind: 'slider', label: 'Wind', min: -1, max: 1,
                value: () => model.wind,
                onValueChanged: (value) => { model.wind = value; },
            },
        ],
        glow: { colour: () => 0xff8a3c, brightness: () => 0.15 + 2 * model.light },
        update: model.update,
    };
}
