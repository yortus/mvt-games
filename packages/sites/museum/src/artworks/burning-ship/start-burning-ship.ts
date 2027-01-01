import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { BURNING_SHIP } from './burning-ship';
import { BURNING_SHIP_SKIES, createBurningShipModel } from './models';
import { BurningShipView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the burning fleet, at a stop on its voyage that `random` chooses. */
export function startBurningShip({ random }: ArtworkOptions): ArtworkSession {
    const model = createBurningShipModel({ random });
    return {
        view: BurningShipView({ model, width: BURNING_SHIP.width, height: BURNING_SHIP.height }),
        controls: [
            {
                kind: 'choice', label: 'Sky', options: ['Fire', 'Moon', 'Dawn'],
                index: () => BURNING_SHIP_SKIES.indexOf(model.sky),
                onIndexChanged: (index) => { model.sky = BURNING_SHIP_SKIES[index]; },
            },
            {
                kind: 'slider', label: 'Brightness', min: 0.4, max: 2,
                value: () => model.glow,
                onValueChanged: (value) => { model.glow = value; },
            },
            { kind: 'button', label: 'Next view', onPressed: model.sailOn },
        ],
        update: model.update,
    };
}
