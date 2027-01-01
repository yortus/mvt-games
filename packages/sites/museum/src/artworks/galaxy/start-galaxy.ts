import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { GALAXY } from './galaxy';
import { createGalaxyModel, GALAXY_ARM_KINDS } from './models';
import { GalaxyView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the galaxy, with arms made of stars, about to wind up. */
export function startGalaxy({ random }: ArtworkOptions): ArtworkSession {
    const model = createGalaxyModel({ random });
    return {
        view: GalaxyView({ model, width: GALAXY.width, height: GALAXY.height }),
        controls: [
            {
                kind: 'choice', label: 'The arms are made of', options: ['Stars', 'Waves'],
                index: () => GALAXY_ARM_KINDS.indexOf(model.armKind),
                onIndexChanged: (index) => { model.armKind = GALAXY_ARM_KINDS[index]; },
            },
            {
                kind: 'slider', label: 'Speed', min: 0, max: 3,
                value: () => model.speed,
                onValueChanged: (value) => { model.speed = value; },
            },
            { kind: 'button', label: 'Unwind', onPressed: model.unwind },
        ],
        glow: { colour: () => 0xa9b8ff, brightness: () => 0.12 + 0.4 * model.light },
        update: model.update,
    };
}
