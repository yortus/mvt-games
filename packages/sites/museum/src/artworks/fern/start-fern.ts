import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FERN } from './fern';
import { createFernModel, FERN_KINDS } from './models';
import { FernView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the fern, from its first dot. `random` throws the dice. */
export function startFern({ random }: ArtworkOptions): ArtworkSession {
    const model = createFernModel({ random });
    return {
        view: FernView({ model, width: FERN.width, height: FERN.height }),
        controls: [
            {
                kind: 'choice', label: 'Leaf', options: ['Broad', 'Narrow', 'Barbed'],
                index: () => FERN_KINDS.indexOf(model.fernKind),
                onIndexChanged: (index) => { model.fernKind = FERN_KINDS[index]; },
            },
            {
                kind: 'slider', label: 'Breeze', min: 0, max: 1,
                value: () => model.breeze,
                onValueChanged: (value) => { model.breeze = value; },
            },
            { kind: 'button', label: 'Grow again', onPressed: model.growAgain },
        ],
        update: model.update,
    };
}
