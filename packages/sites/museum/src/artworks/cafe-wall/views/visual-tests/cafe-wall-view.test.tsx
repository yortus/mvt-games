import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { type CafeWallModel, createCafeWallModel } from '../../models';
import { CafeWallView } from '../cafe-wall-view';

canvasTest('grey mortar, with a ruler', () => createWall((model) => model.layRuler(4)));
canvasTest('pale mortar', () => createWall((model) => {
    model.mortar = 1;
}));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createWall(change: (model: CafeWallModel) => void): ReturnType<typeof CafeWallView> {
    const model = createCafeWallModel({ random: createRandom({ seed: 1 }) });
    model.shiftTo(0.3);
    change(model);
    return CafeWallView({ model, width: 300, height: 240 });
}
