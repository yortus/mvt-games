import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FROST } from './frost';
import { createFrostModel } from './models';
import { FrostView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the frost, about half grown. */
export function startFrost({ random }: ArtworkOptions): ArtworkSession {
    const model = createFrostModel({ random, windowHeight: FROST.height / FROST.width });
    return {
        view: FrostView({ model, width: FROST.width, height: FROST.height }),
        controls: [
            {
                kind: 'slider', label: 'Cold', min: 0.3, max: 4,
                value: () => model.cold,
                onValueChanged: (value) => { model.cold = value; },
            },
            { kind: 'button', label: 'Clear the window', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}
