import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { JULIA } from './julia';
import { createJuliaModel, JULIA_PALETTES } from './models';
import { JuliaView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the Julia set, from a point on its path that `random` chooses. */
export function startJulia({ random }: ArtworkOptions): ArtworkSession {
    const model = createJuliaModel({ random });
    return {
        view: JuliaView({ model, width: JULIA.width, height: JULIA.height }),
        controls: [
            {
                kind: 'slider', label: 'Drift', min: 0, max: 3,
                value: () => model.driftSpeed,
                onValueChanged: (value) => { model.driftSpeed = value; },
            },
            {
                kind: 'choice', label: 'Colours', options: ['Ember', 'Ice', 'Moss'],
                index: () => JULIA_PALETTES.indexOf(model.palette),
                onIndexChanged: (index) => { model.palette = JULIA_PALETTES[index]; },
            },
        ],
        update: model.update,
    };
}
