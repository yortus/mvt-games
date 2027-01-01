import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CAFE_WALL } from './cafe-wall';
import { createCafeWallModel } from './models';
import { CafeWallView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the wall, part way through its sway. */
export function startCafeWall({ random }: ArtworkOptions): ArtworkSession {
    const model = createCafeWallModel({ random });
    return {
        view: CafeWallView({ model, width: CAFE_WALL.width, height: CAFE_WALL.height }),
        controls: [
            {
                kind: 'slider', label: 'Mortar', min: 0, max: 1,
                value: () => model.mortar,
                onValueChanged: (value) => { model.mortar = value; },
            },
            {
                kind: 'slider', label: 'Shift of the rows', min: -0.5, max: 0.5,
                value: () => model.shift,
                onValueChanged: model.shiftTo,
            },
        ],
        update: model.update,
    };
}
