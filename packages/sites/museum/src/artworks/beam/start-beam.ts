import type { ArtworkSession } from '../artwork';
import { BEAM } from './beam';
import { createBeamModel, SLOWINGS } from './models';
import { BeamView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the television, at its slowest. */
export function startBeam(): ArtworkSession {
    const model = createBeamModel();
    return {
        view: BeamView({ model, width: BEAM.width, height: BEAM.height }),
        controls: [
            {
                kind: 'choice', label: 'Times slower', options: SLOWINGS.map((each) => (each === 1 ? 'Full speed' : each.toLocaleString('en'))),
                index: () => model.slowingIndex,
                onIndexChanged: (index) => { model.slowingIndex = index; },
            },
            { kind: 'button', label: 'Clear the stains', onPressed: model.clearStains },
        ],
        glow: { colour: () => 0x7fc4e8, brightness: () => (SLOWINGS[model.slowingIndex] === 1 ? 1.7 : 0.9) },
        update: model.update,
    };
}
