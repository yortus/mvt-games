import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { type BatikDye, createBatikModel } from '../../models';
import { BatikView } from '../batik-view';

canvasTest('in indigo', () => createBatik('indigo', 11));
canvasTest('folded twice, in madder', () => createBatik('madder', 2));

/** Draws it a quarter of its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createBatik(dye: BatikDye, folds: number): ReturnType<typeof BatikView> {
    const model = createBatikModel({ random: createRandom({ seed: 1 }) });
    model.dye = dye;
    model.folds = folds;
    return BatikView({ model, width: 120, height: 150 });
}
