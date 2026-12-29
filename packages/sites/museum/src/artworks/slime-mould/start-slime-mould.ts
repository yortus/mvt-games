import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createSlimeMouldModel } from './models';
import { SLIME_MOULD } from './slime-mould';
import { SlimeMouldView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the slime mould, with its first paths made between the crumbs. */
export function startSlimeMould({ random }: ArtworkOptions): ArtworkSession {
    const model = createSlimeMouldModel({ random });
    return {
        view: SlimeMouldView({ model, width: SLIME_MOULD.width, height: SLIME_MOULD.height }),
        controls: [
            {
                kind: 'slider', label: 'Hunger', min: 0, max: 1,
                value: () => model.hunger,
                onValueChanged: (value) => { model.hunger = value; },
            },
            { kind: 'button', label: 'Start again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}
