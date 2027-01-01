import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { LIGHTNING } from './lightning';
import { createLightningModel } from './models';
import { LightningView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the storm, with its first bolt a moment away. */
export function startLightning({ random }: ArtworkOptions): ArtworkSession {
    const model = createLightningModel({ random });
    return {
        view: LightningView({ model, width: LIGHTNING.width, height: LIGHTNING.height }),
        controls: [
            {
                kind: 'slider', label: 'Strikes per minute', min: 0, max: 24,
                value: () => model.boltsPerMinute,
                onValueChanged: (value) => { model.boltsPerMinute = value; },
            },
            {
                kind: 'slider', label: 'Branching', min: 0, max: 1,
                value: () => model.forking,
                onValueChanged: (value) => { model.forking = value; },
            },
        ],
        glow: { colour: () => 0xb9c6ff, brightness: () => 0.05 + 2.6 * model.flash },
        update: model.update,
    };
}
