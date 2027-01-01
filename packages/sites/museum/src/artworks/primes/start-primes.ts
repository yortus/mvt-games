import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPrimesModel, MAX_FIRST_NUMBER, SPIRALS } from './models';
import { PRIMES } from './primes';
import { PrimesView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts counting, from 1. Every ticket has the same primes, so nothing here is left to chance. */
export function startPrimes(_options: ArtworkOptions): ArtworkSession {
    const model = createPrimesModel();
    return {
        view: PrimesView({ model, width: PRIMES.width, height: PRIMES.height }),
        controls: [
            {
                kind: 'choice', label: 'Spiral', options: ['Square', 'Round'],
                index: () => SPIRALS.indexOf(model.spiral),
                onIndexChanged: (index) => { model.spiral = SPIRALS[index]; },
            },
            {
                kind: 'slider', label: 'Start at', min: 1, max: MAX_FIRST_NUMBER,
                value: () => model.firstNumber,
                onValueChanged: (value) => { model.firstNumber = value; },
            },
            { kind: 'button', label: 'Count again', onPressed: model.countAgain },
        ],
        update: model.update,
    };
}
