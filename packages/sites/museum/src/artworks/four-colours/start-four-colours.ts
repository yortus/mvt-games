import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { FOUR_COLOURS } from './four-colours';
import { createFourColoursModel } from './models';
import { FourColoursView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts a map, part coloured. */
export function startFourColours({ random }: ArtworkOptions): ArtworkSession {
    const model = createFourColoursModel({ random });
    return {
        view: FourColoursView({ model, width: FOUR_COLOURS.width, height: FOUR_COLOURS.height }),
        controls: [
            {
                kind: 'choice', label: 'Colours to use', options: COLOUR_COUNTS.map(String),
                index: () => COLOUR_COUNTS.indexOf(model.colourCount),
                onIndexChanged: (index) => { model.colourCount = COLOUR_COUNTS[index]; },
            },
            {
                kind: 'slider', label: 'Speed', min: 1, max: 20,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Another map', onPressed: model.drawMap },
        ],
        update: model.update,
    };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const COLOUR_COUNTS: readonly number[] = [3, 4, 5];
