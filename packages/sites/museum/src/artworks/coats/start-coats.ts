import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { COATS } from './coats';
import { COATS_TO_CHOOSE, createCoatsModel } from './models';
import { CoatsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the leopard's coat, with its first spots showing. */
export function startCoats({ random }: ArtworkOptions): ArtworkSession {
    const model = createCoatsModel({ random, columns: COLUMNS, rows: Math.round((COLUMNS * COATS.height) / COATS.width) });
    return {
        view: CoatsView({ model, width: COATS.width, height: COATS.height }),
        controls: [
            {
                kind: 'choice', label: 'Animal', options: COATS_TO_CHOOSE.map((coat) => coat.name),
                index: () => model.coatIndex,
                onIndexChanged: (index) => { model.coatIndex = index; },
            },
            {
                kind: 'slider', label: 'Spots, stripes, network', min: 0, max: 1,
                value: () => model.balance,
                onValueChanged: (value) => { model.balance = value; },
            },
            { kind: 'button', label: 'Start again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 116;
