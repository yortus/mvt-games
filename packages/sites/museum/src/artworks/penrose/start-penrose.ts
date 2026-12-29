import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPenroseModel, SYMMETRIES } from './models';
import { PENROSE } from './penrose';
import { computeFloorRadius, PenroseView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts Penrose's own tiling. `random` chooses which part of the endless floor to show. */
export function startPenrose({ random }: ArtworkOptions): ArtworkSession {
    const { width, height } = PENROSE;
    const model = createPenroseModel({ random, radius: computeFloorRadius(width, height) });
    return {
        view: PenroseView({ model, width, height }),
        controls: [
            {
                kind: 'choice', label: 'Points on each star', options: SYMMETRIES.map(String),
                index: () => SYMMETRIES.indexOf(model.symmetry),
                onIndexChanged: (index) => { model.symmetry = SYMMETRIES[index]; },
            },
            {
                kind: 'slider', label: 'Gaps', min: 0, max: 1,
                value: () => model.gaps,
                onValueChanged: (value) => { model.gaps = value; },
            },
        ],
        update: model.update,
    };
}
