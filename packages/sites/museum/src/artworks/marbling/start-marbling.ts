import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { MARBLING_PALETTES } from './data';
import { MARBLING } from './marbling';
import { COMBS, createMarblingModel } from './models';
import { MarblingView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the bath, with most of its paint dropped in. */
export function startMarbling({ random }: ArtworkOptions): ArtworkSession {
    const model = createMarblingModel({ random });
    return {
        view: MarblingView({ model, width: MARBLING.width, height: MARBLING.height }),
        controls: [
            {
                kind: 'choice', label: 'Comb', options: COMBS,
                index: () => model.combIndex,
                onIndexChanged: (index) => { model.combIndex = index; },
            },
            {
                kind: 'choice', label: 'Paints', options: MARBLING_PALETTES.map((palette) => palette.name),
                index: () => model.paletteIndex,
                onIndexChanged: (index) => { model.paletteIndex = index; },
            },
            { kind: 'button', label: 'New sheet', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
