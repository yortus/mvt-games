import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CIRCLES } from './circles';
import { createCirclesModel, DRAWINGS, MAX_CIRCLES } from './models';
import { CirclesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the circles, on a drawing that `random` chooses. */
export function startCircles({ random }: ArtworkOptions): ArtworkSession {
    const model = createCirclesModel({ random });
    return {
        view: CirclesView({ model, width: CIRCLES.width, height: CIRCLES.height }),
        controls: [
            {
                kind: 'choice', label: 'Drawing', options: ['Star', 'Cat', 'Whale', 'Yours'],
                index: () => DRAWINGS.indexOf(model.drawing),
                onIndexChanged: (index) => { model.drawing = DRAWINGS[index]; },
            },
            {
                kind: 'slider', label: 'Circles', min: 1, max: MAX_CIRCLES,
                value: () => model.circleCount,
                onValueChanged: (value) => { model.circleCount = value; },
            },
        ],
        update: model.update,
    };
}
