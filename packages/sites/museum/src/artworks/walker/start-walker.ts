import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { WALKER } from './walker';
import { createWalkerModel, UPPER_ROD_LENGTH } from './models';
import { WalkerAudioView, WalkerView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the machine, walking. */
export function startWalker({ playSound }: ArtworkOptions): ArtworkSession {
    const model = createWalkerModel();
    return {
        view: new Container({
            children: [
                WalkerView({ model, width: WALKER.width, height: WALKER.height }),
                WalkerAudioView({ playSound, footprintCount: () => model.footprintCount }),
            ],
        }),
        controls: [
            {
                kind: 'slider', label: 'Speed', min: 0, max: 30,
                value: () => model.turnsPerMinute,
                onValueChanged: (value) => { model.turnsPerMinute = value; },
            },
            {
                kind: 'slider', label: 'Length of the red rod', min: UPPER_ROD_LENGTH - MOST_CHANGE, max: UPPER_ROD_LENGTH + MOST_CHANGE,
                value: () => model.upperRodLength,
                onValueChanged: (value) => { model.upperRodLength = value; },
            },
            { kind: 'button', label: 'Right length', onPressed: () => { model.upperRodLength = UPPER_ROD_LENGTH; } },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much longer or shorter than Jansen's own length the red rod can be. The legs still go round at both ends of this. */
const MOST_CHANGE = 5;
