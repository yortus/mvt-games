import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CLOCK } from './clock';
import { createClockModel, LONGEST_PENDULUM, SHORTEST_PENDULUM } from './models';
import { ClockAudioView, ClockView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the clock, already going. */
export function startClock({ playSound }: ArtworkOptions): ArtworkSession {
    const model = createClockModel();
    return {
        view: new Container({
            children: [
                ClockView({ model, width: CLOCK.width, height: CLOCK.height }),
                ClockAudioView({ playSound, beatCount: () => model.beatCount }),
            ],
        }),
        controls: [
            {
                kind: 'slider', label: 'Pendulum length', min: SHORTEST_PENDULUM, max: LONGEST_PENDULUM,
                value: () => model.length,
                onValueChanged: (value) => { model.length = value; },
            },
            { kind: 'button', label: 'Start it swinging', onPressed: model.push },
        ],
        update: model.update,
    };
}
