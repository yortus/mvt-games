import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createTreeModel } from './models';
import { TREE } from './tree';
import { TreeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the tree, as its leaves open in spring. `random` chooses how each tree follows the rule. */
export function startTree({ random }: ArtworkOptions): ArtworkSession {
    const model = createTreeModel({ random });
    return {
        view: TreeView({ model, width: TREE.width, height: TREE.height }),
        controls: [
            {
                kind: 'slider', label: 'Time of year', min: 0, max: 0.999,
                value: () => model.yearProgress,
                onValueChanged: (value) => { model.yearProgress = value; },
            },
            {
                kind: 'slider', label: 'Wind', min: 0, max: 3,
                value: () => model.wind,
                onValueChanged: (value) => { model.wind = value; },
            },
            { kind: 'button', label: 'Another tree', onPressed: model.plantAnother },
        ],
        update: model.update,
    };
}
