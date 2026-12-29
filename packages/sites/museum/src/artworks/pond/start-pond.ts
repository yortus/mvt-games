import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPondModel } from './models';
import { POND } from './pond';
import { PondView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the rain on the pond, with the fish where `random` puts them. */
export function startPond({ random }: ArtworkOptions): ArtworkSession {
    const model = createPondModel({ random });
    return {
        view: PondView({ model, width: POND.width, height: POND.height }),
        controls: [
            {
                kind: 'slider', label: 'Rain', min: 0, max: 1,
                value: () => model.rain,
                onValueChanged: (value) => { model.rain = value; },
            },
        ],
        update: model.update,
    };
}
