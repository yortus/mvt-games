import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createTwoPensModel, MAX_DETUNE, RHYTHMS } from './models';
import { TWO_PENS } from './two-pens';
import { TwoPensView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the pens, on a clean sheet. `random` chooses how each drawing begins. */
export function startTwoPens({ random }: ArtworkOptions): ArtworkSession {
    const model = createTwoPensModel({ random });
    return {
        view: TwoPensView({ model, width: TWO_PENS.width, height: TWO_PENS.height }),
        controls: [
            {
                kind: 'choice', label: 'Ratio', options: RHYTHMS.map(([across, down]) => `${across}:${down}`),
                index: () => RHYTHMS.indexOf(model.rhythm),
                onIndexChanged: (index) => { model.rhythm = RHYTHMS[index]; },
            },
            {
                kind: 'slider', label: 'Out of tune', min: -MAX_DETUNE, max: MAX_DETUNE,
                value: () => model.detune,
                onValueChanged: (value) => { model.detune = value; },
            },
            { kind: 'button', label: 'Draw again', onPressed: model.swingAgain },
        ],
        update: model.update,
    };
}
