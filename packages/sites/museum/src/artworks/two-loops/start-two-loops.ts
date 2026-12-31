import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createLoopsModel } from './models';
import { TWO_LOOPS } from './two-loops';
import { LoopsAudioView, LoopsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the two loops together, on the tune that `random` writes. */
export function startTwoLoops({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createLoopsModel({ random });
    return {
        view: new Container({
            children: [
                LoopsView({ model, size: TWO_LOOPS.width }),
                LoopsAudioView({ playSound, loops: model }),
            ],
        }),
        controls: [
            {
                kind: 'slider', label: 'Inner ring gains', min: 0, max: 1,
                value: () => model.drift,
                onValueChanged: (value) => { model.drift = value; },
            },
            { kind: 'button', label: 'Bring them together', onPressed: model.bringTogether },
        ],
        update: model.update,
    };
}
