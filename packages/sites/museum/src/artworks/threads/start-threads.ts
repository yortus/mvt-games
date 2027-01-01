import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createThreadsModel, WAYS_TO_SORT } from './models';
import { THREADS } from './threads';
import { ThreadsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts a tangle, half way to being sorted. */
export function startThreads({ random }: ArtworkOptions): ArtworkSession {
    const model = createThreadsModel({ random });
    return {
        view: ThreadsView({ model, width: THREADS.width, height: THREADS.height }),
        controls: [
            {
                kind: 'choice', label: 'Method', options: [...WAYS_TO_SORT.map((way) => way.name), 'You'],
                index: () => (model.isByHand ? WAYS_TO_SORT.length : model.wayIndex),
                onIndexChanged: (index) => {
                    if (index === WAYS_TO_SORT.length) model.sortByHand();
                    else model.wayIndex = index;
                },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 4,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Shuffle', onPressed: model.tangle },
        ],
        update: model.update,
    };
}
