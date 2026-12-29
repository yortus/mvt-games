import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createMunkerModel } from './models';
import { MUNKER } from './munker';
import { MunkerView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the balls drifting, two of them in each third of the picture. */
export function startMunker({ random }: ArtworkOptions): ArtworkSession {
    const model = createMunkerModel({ random });
    return {
        view: MunkerView({ model, size: MUNKER.width }),
        controls: [
            {
                kind: 'choice', label: 'Stripes in front', options: ['Off', 'On'],
                index: () => (model.areStripesInFront ? 1 : 0),
                onIndexChanged: (index) => { model.areStripesInFront = index === 1; },
            },
            {
                kind: 'slider', label: 'Number of stripes', min: 6, max: 40,
                value: () => model.stripeCount,
                onValueChanged: (value) => { model.stripeCount = Math.round(value); },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 3,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
        ],
        update: model.update,
    };
}
