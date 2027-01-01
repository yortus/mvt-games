import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { MARBLES } from './marbles';
import { createMarblesModel } from './models';
import { MarblesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the board at a number that isn't far from one that turns over a long row of bridges. */
export function startMarbles({ random }: ArtworkOptions): ArtworkSession {
    const model = createMarblesModel({ total: 52 + random.nextIndex(9) });
    return {
        view: MarblesView({ model, width: MARBLES.width, height: MARBLES.height }),
        controls: [
            {
                kind: 'slider', label: 'Supply of marbles', min: 0, max: 5,
                value: () => model.dropsPerSecond,
                onValueChanged: (value) => { model.dropsPerSecond = value; },
            },
            { kind: 'button', label: 'Start from 0', onPressed: () => { model.startFrom(0); } },
            { kind: 'button', label: 'Start from 250', onPressed: () => { model.startFrom(250); } },
        ],
        update: model.update,
    };
}
