import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FALLING_BALLS } from './falling-balls';
import { createFallingBallsModel } from './models';
import { FallingBallsAudioView, FallingBallsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the board, with the bars that `random` places. */
export function startFallingBalls({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createFallingBallsModel({ random });
    return {
        view: new Container({
            children: [
                FallingBallsView({ model, width: FALLING_BALLS.width, height: FALLING_BALLS.height }),
                FallingBallsAudioView({ playSound, hits: model }),
            ],
        }),
        controls: [
            {
                kind: 'slider', label: 'Balls a minute', min: 0, max: 90,
                value: () => model.ballsPerMinute,
                onValueChanged: (value) => { model.ballsPerMinute = value; },
            },
            { kind: 'button', label: 'Clear the bars', onPressed: model.clearBars },
            { kind: 'button', label: 'Put them back', onPressed: model.restoreBars },
        ],
        update: model.update,
    };
}
