import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createPlateModel, PLATE_NOTES } from './models';
import { PLATE } from './plate';
import { PlateAudioView, PlateView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the plate, with its sand spread evenly, on the note that `random` chooses. */
export function startPlate({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createPlateModel({ random });
    return {
        view: new Container({
            children: [
                PlateView({ model, width: PLATE.width, height: PLATE.height }),
                PlateAudioView({ playSound, strokeCount: () => model.strokeCount, note: () => PLATE_NOTES[model.noteIndex].note }),
            ],
        }),
        controls: [
            {
                kind: 'choice', label: 'Note', options: PLATE_NOTES.map((_, i) => String(i + 1)),
                index: () => model.noteIndex,
                onIndexChanged: (index) => { model.noteIndex = index; },
            },
            { kind: 'button', label: 'Scatter the sand', onPressed: model.scatter },
        ],
        update: model.update,
    };
}
