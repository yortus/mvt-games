import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { INK_WASH } from './ink-wash';
import { createInkWashModel } from './models';
import { InkWashView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the scroll, with its far hills painted already. */
export function startInkWash({ random }: ArtworkOptions): ArtworkSession {
    const model = createInkWashModel({ random });
    return {
        view: InkWashView({ model, width: INK_WASH.width, height: INK_WASH.height }),
        controls: [
            {
                kind: 'slider', label: 'Mist', min: 0, max: 1,
                value: () => model.mist,
                onValueChanged: (value) => { model.mist = value; },
            },
            { kind: 'button', label: 'New scroll', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
