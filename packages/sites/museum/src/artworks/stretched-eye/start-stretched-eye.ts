import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createStretchedEyeModel } from './models';
import { STRETCHED_EYE, STRETCHED_EYE_VIEWPOINT } from './stretched-eye';
import { StretchedEyeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the eye, wide open. */
export function startStretchedEye({ random }: ArtworkOptions): ArtworkSession {
    const model = createStretchedEyeModel({ random });
    return {
        view: StretchedEyeView({ model, viewpoint: STRETCHED_EYE_VIEWPOINT, width: STRETCHED_EYE.width, height: STRETCHED_EYE.height }),
        controls: [{
            kind: 'slider', label: 'Pupil', min: 0, max: 1,
            value: () => model.pupil,
            onValueChanged: (value) => { model.pupil = value; },
        }],
        update: model.update,
    };
}
