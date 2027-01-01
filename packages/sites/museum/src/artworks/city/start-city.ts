import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CITY } from './city';
import { createCityModel, EVENING, MORNING } from './models';
import { CityView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the city, over the streets and at the hour that `random` chooses. */
export function startCity({ random }: ArtworkOptions): ArtworkSession {
    const model = createCityModel({ random });
    return {
        view: CityView({ model, width: CITY.width, height: CITY.height }),
        controls: [
            {
                kind: 'slider', label: 'Time, 6 pm to 6 am', min: EVENING, max: MORNING,
                value: () => model.hour,
                onValueChanged: (value) => { model.hour = value; },
            },
            { kind: 'button', label: 'Cut the power', onPressed: model.cutPower },
        ],
        glow: {
            colour: () => 0xffb870,
            // It fades over a second or so as the dark spreads, and comes back as slowly
            brightness: () => 0.05 + (0.06 + 0.22 * model.litShare) * (1 - Math.min(1, model.darkReach / NEAR_BLOCKS) + Math.min(1, model.lightReach / NEAR_BLOCKS)),
        },
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How many blocks round the eye give most of the light. */
const NEAR_BLOCKS = 16;
