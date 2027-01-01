import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSnowflakeModel, MAX_SHARPNESS, MIN_SHARPNESS } from './models';
import { SNOWFLAKE } from './snowflake';
import { SnowflakeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts a snowflake, from its first triangle. `random` chooses how sharp each flake's points are. */
export function startSnowflake({ random }: ArtworkOptions): ArtworkSession {
    const model = createSnowflakeModel({ random });
    return {
        view: SnowflakeView({ model, width: SNOWFLAKE.width, height: SNOWFLAKE.height }),
        controls: [
            {
                kind: 'slider', label: 'Sharpness of points', min: MIN_SHARPNESS, max: MAX_SHARPNESS,
                value: () => model.sharpness,
                onValueChanged: (value) => { model.sharpness = value; },
            },
            { kind: 'button', label: 'Grow another', onPressed: model.growAnother },
        ],
        update: model.update,
    };
}
