import type { ArtworkSession } from '../artwork';
import { ANT } from './ant';
import { ANT_RULES, createAntModel } from './models';
import { AntView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the ant on a clean floor. It needs no luck, so it walks the same way every time. */
export function startAnt(): ArtworkSession {
    const model = createAntModel({ columns: COLUMNS, rows: Math.round((COLUMNS * ANT.height) / ANT.width) });
    return {
        view: AntView({ model, width: ANT.width, height: ANT.height }),
        controls: [
            {
                kind: 'choice', label: 'Colours', options: ANT_RULES.map((rules) => rules.name),
                index: () => model.rulesIndex,
                onIndexChanged: (index) => { model.rulesIndex = index; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 3,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Start again', onPressed: model.startAgain },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLUMNS = 128;
