import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FIREFLIES } from './fireflies';
import { createFirefliesModel } from './models';
import { FirefliesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the fireflies, each with its clock at a time of its own. */
export function startFireflies({ random }: ArtworkOptions): ArtworkSession {
    const model = createFirefliesModel({ random });
    return {
        view: FirefliesView({ model, width: FIREFLIES.width, height: FIREFLIES.height }),
        controls: [
            {
                kind: 'slider', label: 'Response to neighbours', min: 0, max: 1,
                value: () => model.attention,
                onValueChanged: (value) => { model.attention = value; },
            },
            { kind: 'button', label: 'Disturb them all', onPressed: model.scatter },
        ],
        glow: { colour: () => 0xc8ff5a, brightness: () => 0.06 + 1.5 * model.brightness },
        update: model.update,
    };
}
