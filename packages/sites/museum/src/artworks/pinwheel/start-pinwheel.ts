import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { ANSWER_COUNTS, createPinwheelModel } from './models';
import { PINWHEEL } from './pinwheel';
import { PinwheelView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the pinwheel, part way through a turn that `random` chooses. */
export function startPinwheel({ random }: ArtworkOptions): ArtworkSession {
    const model = createPinwheelModel({ random });
    return {
        view: PinwheelView({ model, width: PINWHEEL.width, height: PINWHEEL.height }),
        controls: [
            {
                kind: 'choice', label: 'Answers', options: ANSWER_COUNTS.map(String),
                index: () => ANSWER_COUNTS.indexOf(model.answerCount),
                onIndexChanged: (index) => { model.answerCount = ANSWER_COUNTS[index]; },
            },
            {
                kind: 'slider', label: 'Twist', min: -MAX_TWIST, max: MAX_TWIST,
                value: () => model.twist,
                onValueChanged: model.twistTo,
            },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Much more than this, and most guesses never settle on an answer. */
const MAX_TWIST = 0.7;
