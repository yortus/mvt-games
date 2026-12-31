import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createStringModel, FINGER_PLACES, HIGHEST_NOTE, LOWEST_NOTE } from './models';
import { PLUCKED_STRING } from './plucked-string';
import { StringAudioView, StringView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the string, just plucked at the place that `random` chooses. */
export function startPluckedString({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createStringModel({ random });
    return {
        view: new Container({
            children: [
                StringView({ model, width: PLUCKED_STRING.width, height: PLUCKED_STRING.height }),
                StringAudioView({ playSound, string: model, partCount: () => FINGER_PLACES[model.fingerIndex] }),
            ],
        }),
        controls: [
            {
                kind: 'choice', label: 'Finger', options: ['Off', '1/2', '1/3', '1/4'],
                index: () => model.fingerIndex,
                onIndexChanged: (index) => { model.fingerIndex = index; },
            },
            {
                kind: 'slider', label: 'Tuning', min: LOWEST_NOTE, max: HIGHEST_NOTE,
                value: () => model.openNote,
                onValueChanged: (value) => { model.openNote = value; },
            },
        ],
        update: model.update,
    };
}
