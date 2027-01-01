import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createWalkingDotsModel, DOT_ARRANGEMENTS } from './models';
import { WalkingDotsView } from './views';
import { WALKING_DOTS } from './walking-dots';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the walker, part way through a step. */
export function startWalkingDots({ random }: ArtworkOptions): ArtworkSession {
    const model = createWalkingDotsModel({ random });
    return {
        view: WalkingDotsView({ model, size: WALKING_DOTS.width }),
        controls: [
            {
                kind: 'choice', label: 'Lights', options: ['Upright', 'Inverted', 'Scrambled'],
                index: () => DOT_ARRANGEMENTS.indexOf(model.arrangement),
                onIndexChanged: (index) => { model.arrangement = DOT_ARRANGEMENTS[index]; },
            },
            {
                kind: 'slider', label: 'Pace', min: 0, max: 1.8,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
        ],
        update: model.update,
    };
}
