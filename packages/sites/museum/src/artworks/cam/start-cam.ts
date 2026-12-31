import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { CAM } from './cam';
import { CAM_SHAPES, createCamModel } from './models';
import { CamView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the cam, in the first of its shapes. */
export function startCam(_options: ArtworkOptions): ArtworkSession {
    const model = createCamModel();
    return {
        view: CamView({ model, width: CAM.width, height: CAM.height }),
        controls: [
            {
                kind: 'choice', label: 'Shape', options: CAM_SHAPES.map(({ name }) => name),
                index: () => model.shapeIndex,
                onIndexChanged: model.chooseShape,
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 45,
                value: () => model.turnsPerMinute,
                onValueChanged: (value) => { model.turnsPerMinute = value; },
            },
        ],
        update: model.update,
    };
}
