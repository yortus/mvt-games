import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { BALANCE } from './balance';
import { createBalanceModel } from './models';
import { BalanceView, findPictureHeight } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the picture, in balance. */
export function startBalance({ random }: ArtworkOptions): ArtworkSession {
    const { width, height } = BALANCE;
    const model = createBalanceModel({ random, height: findPictureHeight(width, height) });
    return {
        view: BalanceView({ model, width, height }),
        controls: [
            {
                kind: 'slider', label: 'Movement', min: 0, max: 1,
                value: () => model.restlessness,
                onValueChanged: (value) => { model.restlessness = value; },
            },
            { kind: 'button', label: 'Rearrange', onPressed: model.shake },
        ],
        update: model.update,
    };
}
