import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { createWetPaperModel, PAPERS } from './models';
import { WetPaperView } from './views';
import { WET_PAPER } from './wet-paper';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the sheet, with its first flower still running. */
export function startWetPaper({ random }: ArtworkOptions): ArtworkSession {
    const model = createWetPaperModel({ random });
    return {
        view: WetPaperView({ model, width: WET_PAPER.width, height: WET_PAPER.height }),
        controls: [
            {
                kind: 'choice', label: 'Paper', options: PAPERS,
                index: () => model.paperIndex,
                onIndexChanged: (index) => { model.paperIndex = index; },
            },
            { kind: 'button', label: 'New sheet', onPressed: model.startNew },
        ],
        update: model.update,
    };
}
