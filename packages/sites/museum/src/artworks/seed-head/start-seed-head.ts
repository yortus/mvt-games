import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSeedHeadModel, MAX_ANGLE, MIN_ANGLE, SPIRAL_COUNTS } from './models';
import { SEED_HEAD } from './seed-head';
import { SeedHeadView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the seed head, part way through its growth. */
export function startSeedHead({ random }: ArtworkOptions): ArtworkSession {
    const model = createSeedHeadModel({ random });
    return {
        view: SeedHeadView({ model, width: SEED_HEAD.width, height: SEED_HEAD.height }),
        controls: [
            {
                kind: 'slider', label: 'Angle', min: MIN_ANGLE, max: MAX_ANGLE,
                value: () => model.angle,
                onValueChanged: (value) => { model.angle = value; },
            },
            {
                kind: 'choice', label: 'Highlight spirals', options: SPIRAL_COUNTS.map((count) => (count === 0 ? 'None' : String(count))),
                index: () => SPIRAL_COUNTS.indexOf(model.spiralCount),
                onIndexChanged: (index) => { model.spiralCount = SPIRAL_COUNTS[index]; },
            },
        ],
        update: model.update,
    };
}
