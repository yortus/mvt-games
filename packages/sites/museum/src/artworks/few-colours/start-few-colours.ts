import type { ArtworkSession } from '../artwork';
import { FEW_COLOURS } from './few-colours';
import { createFewColoursModel, MIXINGS, MOST_DOUBLINGS } from './models';
import { FewColoursView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the sunset, with four colours. */
export function startFewColours(): ArtworkSession {
    const model = createFewColoursModel();
    return {
        view: FewColoursView({ model, width: FEW_COLOURS.width, height: FEW_COLOURS.height }),
        controls: [
            {
                kind: 'slider', label: 'Colours, from 2 to 256', min: 1, max: MOST_DOUBLINGS,
                value: () => model.doublings,
                onValueChanged: (value) => { model.doublings = value; },
            },
            {
                kind: 'choice', label: 'Mixing', options: MIXINGS,
                index: () => model.mixingIndex,
                onIndexChanged: (index) => { model.mixingIndex = index; },
            },
        ],
        glow: { colour: () => 0xffa36b, brightness: () => 1.5 },
        update: model.update,
    };
}
