import type { ArtworkSession } from '../artwork';
import { createWaterfallModel, TIMES_OF_DAY } from './models';
import { WaterfallView } from './views';
import { WATERFALL } from './waterfall';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Starts the waterfall, by day. */
export function startWaterfall(): ArtworkSession {
    const model = createWaterfallModel();
    return {
        view: WaterfallView({ model, width: WATERFALL.width, height: WATERFALL.height }),
        controls: [
            {
                kind: 'choice', label: 'Same picture, other colours', options: TIMES_OF_DAY,
                index: () => model.timeIndex,
                onIndexChanged: (index) => { model.timeIndex = index; },
            },
            {
                kind: 'slider', label: 'Flow', min: 0, max: 2,
                value: () => model.flow,
                onValueChanged: (value) => { model.flow = value; },
            },
        ],
        glow: { colour: () => [0xa8d4ff, 0xffa878, 0x6f8cff][model.timeIndex], brightness: () => (model.heldNumber === undefined ? [1.9, 1.5, 0.9][model.timeIndex] : 0.6) },
        update: model.update,
    };
}
