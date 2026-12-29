import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { SEASONS } from './data';
import { LANDSCAPE } from './landscape';
import { createLandscapeModel } from './models';
import { LandscapeView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the landscape, partly painted. */
export function startLandscape({ random }: ArtworkOptions): ArtworkSession {
    const model = createLandscapeModel({ random });
    return {
        view: LandscapeView({ model, width: LANDSCAPE.width, height: LANDSCAPE.height }),
        controls: [
            {
                kind: 'choice', label: 'Season', options: SEASONS.map((season) => season.name),
                index: () => model.seasonIndex,
                onIndexChanged: (index) => { model.seasonIndex = index; },
            },
            { kind: 'button', label: 'New canvas', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
