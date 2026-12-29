import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createTracksModel } from './models';
import { TRACKS } from './tracks';
import { TracksView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the chamber, with its first particle about to come in. */
export function startTracks({ random }: ArtworkOptions): ArtworkSession {
    const model = createTracksModel({ random, chamberWidth: TRACKS.width / TRACKS.height });
    return {
        view: TracksView({ model, width: TRACKS.width, height: TRACKS.height }),
        controls: [
            {
                kind: 'slider', label: 'Magnetic field', min: -1, max: 1,
                value: () => model.magnet,
                onValueChanged: (value) => { model.magnet = value; },
            },
            {
                kind: 'slider', label: 'Energy', min: 0, max: 1,
                value: () => model.energy,
                onValueChanged: (value) => { model.energy = value; },
            },
        ],
        glow: { colour: () => 0x8fc4ff, brightness: () => 0.12 + 0.45 * model.brightness },
        update: model.update,
    };
}
