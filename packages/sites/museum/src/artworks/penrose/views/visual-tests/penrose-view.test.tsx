import { canvasTest } from 'v-snap';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPenroseModel } from '../../models';
import { computeFloorRadius, PenroseView } from '../penrose-view';

const WIDTH = 320;
const HEIGHT = 240;
const createModel = () => createPenroseModel({ random: createRandom({ seed: 1 }), radius: computeFloorRadius(WIDTH, HEIGHT) });

canvasTest("Penrose's own tiles", () => PenroseView({ model: createModel(), width: WIDTH, height: HEIGHT }));

canvasTest('changing to another tiling, from where it was touched', async () => {
    const model = createModel();
    const view = PenroseView({ model, width: WIDTH, height: HEIGHT });
    model.touch(-3, 1);
    // The first step takes up the touch, and the second spreads the change
    await advanceTime(16, model, view);
    await advanceTime(2000, model, view);
    return view;
});
