import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { DOTS } from './dots';
import { createDotsModel } from './models';
import { DotsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the bay, with a little over half of its dots painted. */
export function startDots({ random }: ArtworkOptions): ArtworkSession {
    const model = createDotsModel({ random });
    return {
        view: DotsView({ model, width: DOTS.width, height: DOTS.height }),
        controls: [
            {
                kind: 'slider', label: 'Dot size', min: 0.4, max: 1.6,
                value: () => model.dotSize,
                onValueChanged: (value) => { model.dotSize = value; },
            },
            { kind: 'button', label: 'New canvas', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
