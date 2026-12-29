import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createOceanModel, STRONGEST_WIND } from './models';
import { OCEAN } from './ocean';
import { OceanView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the ocean, with the waves and the wind's direction that `random` chooses. */
export function startOcean({ random }: ArtworkOptions): ArtworkSession {
    const model = createOceanModel({ random });
    const findHeight = (): number => Math.max(0, Math.min(1, (model.sun[1] + 0.05) / 0.4));
    return {
        view: OceanView({ model, width: OCEAN.width, height: OCEAN.height }),
        controls: [{
            kind: 'slider', label: 'Wind', min: 0, max: STRONGEST_WIND,
            value: () => model.wind,
            onValueChanged: (value) => { model.wind = value; },
        }],
        glow: {
            colour: () => {
                const high = findHeight();
                return (Math.round(255 - 95 * high) << 16) | (Math.round(150 + 56 * high) << 8) | Math.round(96 + 159 * high);
            },
            brightness: () => 0.12 + 0.35 * findHeight(),
        },
        update: model.update,
    };
}
