import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createStarsModel, MAX_ANGLE, MIN_ANGLE, STAR_TILINGS } from './models';
import { STARS } from './stars';
import { StarsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the star pattern, on a floor and at an angle that `random` chooses. */
export function startStars({ random }: ArtworkOptions): ArtworkSession {
    const model = createStarsModel({ random });
    return {
        view: StarsView({ model, width: STARS.width, height: STARS.height }),
        controls: [
            {
                kind: 'choice', label: 'Points', options: ['8', '12', '6'],
                index: () => STAR_TILINGS.indexOf(model.tiling),
                onIndexChanged: (index) => { model.tiling = STAR_TILINGS[index]; },
            },
            {
                kind: 'slider', label: 'Angle', min: MIN_ANGLE, max: MAX_ANGLE,
                value: () => model.angle,
                onValueChanged: (value) => { model.angle = value; },
            },
        ],
        update: model.update,
    };
}
