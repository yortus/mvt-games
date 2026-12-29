import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { BATIK } from './batik';
import { BATIK_DYES, createBatikModel, MAX_FOLDS } from './models';
import { BatikView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the folded cloth, from a pattern that `random` chooses. */
export function startBatik({ random }: ArtworkOptions): ArtworkSession {
    const model = createBatikModel({ random });
    return {
        view: BatikView({ model, width: BATIK.width, height: BATIK.height }),
        controls: [
            {
                kind: 'slider', label: 'Folds', min: 1, max: MAX_FOLDS,
                value: () => model.folds,
                onValueChanged: (value) => { model.folds = value; },
            },
            {
                kind: 'choice', label: 'Dye', options: ['Indigo', 'Madder', 'Weld'],
                index: () => BATIK_DYES.indexOf(model.dye),
                onIndexChanged: (index) => { model.dye = BATIK_DYES[index]; },
            },
        ],
        update: model.update,
    };
}
