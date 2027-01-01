import { Container } from 'pixi.js';
import type { ArtworkOptions, ArtworkSession } from '../artwork';
import { GALTON_BOARD } from './galton-board';
import { createGaltonBoardModel, ROW_CHOICES } from './models';
import { GaltonBoardAudioView, GaltonBoardView } from './views';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the board, with its bins empty. */
export function startGaltonBoard({ random, playSound }: ArtworkOptions): ArtworkSession {
    const model = createGaltonBoardModel({ random });
    return {
        view: new Container({
            children: [
                GaltonBoardView({ model, width: GALTON_BOARD.width }),
                GaltonBoardAudioView({ playSound, landingCount: () => model.landingCount, lastBin: () => model.lastBin }),
            ],
        }),
        controls: [
            {
                kind: 'slider', label: 'Balls a minute', min: 0, max: 900,
                value: () => model.ballsPerMinute,
                onValueChanged: (value) => { model.ballsPerMinute = value; },
            },
            {
                kind: 'choice', label: 'Rows of pins', options: ROW_CHOICES.map(({ rowCount }) => String(rowCount)),
                index: () => ROW_CHOICES.findIndex(({ rowCount }) => rowCount === model.rowCount),
                onIndexChanged: (index) => { model.rowCount = ROW_CHOICES[index].rowCount; },
            },
            { kind: 'button', label: 'Empty the bins', onPressed: model.empty },
        ],
        update: model.update,
    };
}
