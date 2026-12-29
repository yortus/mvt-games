import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { ENDLESS_FLOOR } from './endless-floor';
import { createEndlessFloorModel, FLOOR_TILINGS } from './models';
import { EndlessFloorView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the floor, sliding in a direction that `random` chooses. */
export function startEndlessFloor({ random }: ArtworkOptions): ArtworkSession {
    const model = createEndlessFloorModel({ random });
    return {
        view: EndlessFloorView({ model, width: ENDLESS_FLOOR.width, height: ENDLESS_FLOOR.height }),
        controls: [
            {
                kind: 'choice', label: 'Sides of each tile', options: FLOOR_TILINGS.map((tiling) => String(tiling.sides)),
                index: () => FLOOR_TILINGS.indexOf(model.tiling),
                onIndexChanged: (index) => { model.tiling = FLOOR_TILINGS[index]; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 1,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
        ],
        update: model.update,
    };
}
