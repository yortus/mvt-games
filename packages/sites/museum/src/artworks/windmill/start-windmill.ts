import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createWindmillModel, MILL_LIGHTS } from './models';
import { WindmillView } from './views';
import { WINDMILL } from './windmill';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the mill, already turning. */
export function startWindmill({ random }: ArtworkOptions): ArtworkSession {
    const model = createWindmillModel({ random });
    return {
        view: WindmillView({ model, size: WINDMILL.width }),
        controls: [
            {
                kind: 'choice', label: 'Light on the mill', options: ['None', 'Front', 'Back'],
                index: () => MILL_LIGHTS.indexOf(model.light),
                onIndexChanged: (index) => { model.light = MILL_LIGHTS[index]; },
            },
            {
                kind: 'slider', label: 'Wind', min: 0, max: 1,
                value: () => model.wind,
                onValueChanged: (value) => { model.wind = value; },
            },
        ],
        update: model.update,
    };
}
