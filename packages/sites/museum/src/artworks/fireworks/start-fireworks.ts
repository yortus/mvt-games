import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { findSparkColour } from './data';
import { FIREWORKS } from './fireworks';
import { createFireworksModel, SHELL_KINDS } from './models';
import { FireworksView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the fireworks, with the first one about to go up. */
export function startFireworks({ random }: ArtworkOptions): ArtworkSession {
    const model = createFireworksModel({ random });
    return {
        view: FireworksView({ model, width: FIREWORKS.width, height: FIREWORKS.height }),
        controls: [
            {
                kind: 'slider', label: 'Number of shells', min: 0.1, max: 1.6,
                value: () => model.launchesPerSecond,
                onValueChanged: (value) => { model.launchesPerSecond = value; },
            },
            {
                kind: 'choice', label: 'Shape', options: ['Any', 'Ball', 'Ring', 'Willow'],
                index: () => (model.kind === undefined ? 0 : SHELL_KINDS.indexOf(model.kind) + 1),
                onIndexChanged: (index) => { model.kind = SHELL_KINDS[index - 1]; },
            },
            { kind: 'button', label: 'Grand finale', onPressed: model.startFinale },
        ],
        glow: { colour: () => findSparkColour(model.hue), brightness: () => 0.12 + model.brightness },
        update: model.update,
    };
}
