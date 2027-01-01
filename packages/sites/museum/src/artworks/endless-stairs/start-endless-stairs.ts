import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { ENDLESS_STAIRS } from './endless-stairs';
import { createStairsModel } from './models';
import { StairsAudioView, StairsView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the ball climbing, from the stair that `random` chooses. */
export function startEndlessStairs({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createStairsModel({ random });
    return {
        view: new Container({
            children: [
                StairsView({ model, width: ENDLESS_STAIRS.width, height: ENDLESS_STAIRS.height }),
                StairsAudioView({ playSound, stairs: model }),
            ],
        }),
        controls: [
            {
                kind: 'choice', label: 'Direction', options: ['Up', 'Down'],
                index: () => (model.isClimbing ? 0 : 1),
                onIndexChanged: (index) => { model.isClimbing = index === 0; },
            },
            {
                kind: 'slider', label: 'Speed', min: 30, max: 200,
                value: () => model.stepsPerMinute,
                onValueChanged: (value) => { model.stepsPerMinute = value; },
            },
        ],
        update: model.update,
    };
}
