import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { BLOCK_PORTRAIT } from './block-portrait';
import { createBlockPortraitModel } from './models';
import { BlockPortraitView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the portrait, up close. */
export function startBlockPortrait({ random }: ArtworkOptions): ArtworkSession {
    const model = createBlockPortraitModel({ random });
    return {
        view: BlockPortraitView({ model, width: BLOCK_PORTRAIT.width, height: BLOCK_PORTRAIT.height }),
        controls: [
            {
                kind: 'slider', label: 'Tiles across', min: 8, max: 40,
                value: () => model.tilesAcross,
                onValueChanged: (value) => { model.tilesAcross = Math.round(value); },
            },
            {
                kind: 'slider', label: 'Distance', min: 0, max: 1,
                value: () => model.distance,
                onValueChanged: (value) => { model.distance = value; },
            },
        ],
        update: model.update,
    };
}
