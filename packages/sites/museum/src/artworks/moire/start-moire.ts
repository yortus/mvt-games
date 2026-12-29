import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createMoireModel, SHEET_PATTERNS } from './models';
import { MOIRE } from './moire';
import { MoireView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the two sheets, with the upper one somewhere on its way about. */
export function startMoire({ random }: ArtworkOptions): ArtworkSession {
    const model = createMoireModel({ random });
    return {
        view: MoireView({ model, size: MOIRE.width }),
        controls: [
            {
                kind: 'choice', label: 'Pattern', options: ['Lines', 'Circles', 'Dots'],
                index: () => SHEET_PATTERNS.indexOf(model.pattern),
                onIndexChanged: (index) => { model.pattern = SHEET_PATTERNS[index]; },
            },
            {
                kind: 'slider', label: 'Angle', min: 0, max: MOST_ANGLE,
                value: () => model.angle,
                onValueChanged: (value) => { model.angle = value; },
            },
            {
                kind: 'slider', label: 'Drift', min: 0, max: 2,
                value: () => model.drift,
                onValueChanged: (value) => { model.drift = value; },
            },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const MOST_ANGLE = 0.35;
