import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createOneLineModel, MAX_FOLDS, MAX_THICKNESS, MIN_FOLDS, MIN_THICKNESS } from './models';
import { ONE_LINE } from './one-line';
import { OneLineView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the line, folded only once. `random` chooses where its lights are. */
export function startOneLine({ random }: ArtworkOptions): ArtworkSession {
    const model = createOneLineModel({ random });
    return {
        view: OneLineView({ model, width: ONE_LINE.width, height: ONE_LINE.height }),
        controls: [
            {
                kind: 'slider', label: 'Stage', min: MIN_FOLDS, max: MAX_FOLDS,
                value: () => model.folds,
                onValueChanged: (value) => { model.folds = value; },
            },
            {
                kind: 'slider', label: 'Thickness', min: MIN_THICKNESS, max: MAX_THICKNESS,
                value: () => model.thickness,
                onValueChanged: (value) => { model.thickness = value; },
            },
        ],
        update: model.update,
    };
}
