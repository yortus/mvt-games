import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CLOTH } from './cloth';
import { CLOTH_RULES, createClothModel } from './models';
import { ClothView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the loom, with a whole cloth already woven. */
export function startCloth({ random }: ArtworkOptions): ArtworkSession {
    const model = createClothModel({ random, columns: COLUMNS, rows: ROWS });
    return {
        view: ClothView({ model, width: CLOTH.width, height: CLOTH.height }),
        controls: [
            {
                kind: 'choice', label: 'Rule', options: CLOTH_RULES.map(String),
                // A rule that the visitor made isn't in the list, so none of it is chosen
                index: () => CLOTH_RULES.indexOf(model.rule),
                onIndexChanged: (index) => { model.rule = CLOTH_RULES[index]; },
            },
            {
                kind: 'slider', label: 'Speed', min: 1, max: 30,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Start from one thread', onPressed: model.startFromOneThread },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 112;
/** More than the picture shows, so that the oldest row has gone from sight before a new one takes its place. */
const ROWS = 112;
