import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPendulumsModel } from './models';
import { PENDULUMS } from './pendulums';
import { PendulumsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the hundred pendulums, from a pose that `random` chooses. */
export function startPendulums({ random }: ArtworkOptions): ArtworkSession {
    const model = createPendulumsModel({ random });
    return {
        view: PendulumsView({ model, width: PENDULUMS.width, height: PENDULUMS.height }),
        controls: [
            {
                // Each step along the slider makes the gap so many times wider, since a gap ten times smaller only delays the parting
                kind: 'slider', label: 'Starting difference', min: Math.log10(NARROWEST), max: Math.log10(WIDEST),
                value: () => Math.log10(model.spread),
                onValueChanged: (value) => { model.spread = 10 ** value; },
            },
            { kind: 'button', label: 'Release again', onPressed: model.letGoAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The narrowest and widest that all the pendulums together can be spread, in radians. */
const NARROWEST = 0.0001;
const WIDEST = 0.5;
