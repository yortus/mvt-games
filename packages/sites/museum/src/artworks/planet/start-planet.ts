import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPlanetModel } from './models';
import { PLANET } from './planet';
import { PlanetView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the planet, as the world that `random` chooses. */
export function startPlanet({ random }: ArtworkOptions): ArtworkSession {
    const model = createPlanetModel({ random });
    return {
        view: PlanetView({ model, width: PLANET.width, height: PLANET.height }),
        controls: [
            {
                kind: 'slider', label: 'Sea level', min: 0, max: 1,
                value: () => model.seaLevel,
                onValueChanged: (value) => { model.seaLevel = value; },
            },
            { kind: 'button', label: 'Another planet', onPressed: model.changeWorld },
        ],
        glow: { colour: () => 0x8fb8ff, brightness: () => 0.3 },
        update: model.update,
    };
}
