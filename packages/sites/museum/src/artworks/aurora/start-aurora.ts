import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createAuroraModel } from './models';
import { AURORA } from './aurora';
import { AuroraView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the aurora, in the stretch of sky that `random` chooses. */
export function startAurora({ random }: ArtworkOptions): ArtworkSession {
    const model = createAuroraModel({ random });
    return {
        view: AuroraView({ model, width: AURORA.width, height: AURORA.height }),
        controls: [
            {
                kind: 'slider', label: 'Solar wind', min: 0, max: 1,
                value: () => model.wind,
                onValueChanged: (value) => { model.wind = value; },
            },
            { kind: 'button', label: 'Solar flare', onPressed: model.startFlare },
        ],
        glow: { colour: () => 0x4dffa0, brightness: () => 0.15 + 0.7 * model.strength },
        update: model.update,
    };
}
