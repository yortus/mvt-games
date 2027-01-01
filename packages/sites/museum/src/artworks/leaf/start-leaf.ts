import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { LEAF } from './leaf';
import { createLeafModel, LEAF_SHAPES } from './models';
import { LeafView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts a beech leaf, with its side veins grown. */
export function startLeaf({ random }: ArtworkOptions): ArtworkSession {
    const model = createLeafModel({ random });
    return {
        view: LeafView({ model, width: LEAF.width, height: LEAF.height }),
        controls: [
            {
                kind: 'choice', label: 'Tree', options: LEAF_SHAPES.map((shape) => shape.tree),
                index: () => model.shapeIndex,
                onIndexChanged: (index) => { model.shapeIndex = index; },
            },
            {
                kind: 'slider', label: 'Autumn', min: 0, max: 1,
                value: () => model.autumn,
                onValueChanged: (value) => { model.autumn = value; },
            },
            { kind: 'button', label: 'Grow another', onPressed: model.growAnother },
        ],
        update: model.update,
    };
}
