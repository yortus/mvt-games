import type { ArtworkSession } from '../artwork';
import { createSameGreyModel } from './models';
import { SAME_GREY } from './same-grey';
import { SameGreyView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the floor, with both tiles in their places. */
export function startSameGrey(): ArtworkSession {
    const model = createSameGreyModel();
    return {
        view: SameGreyView({ model, size: SAME_GREY.width }),
        controls: [{
            kind: 'choice', label: 'Bar between them', options: ['Off', 'On'],
            index: () => (model.isJoined ? 1 : 0),
            onIndexChanged: (index) => { model.isJoined = index === 1; },
        }],
        update: model.update,
    };
}
