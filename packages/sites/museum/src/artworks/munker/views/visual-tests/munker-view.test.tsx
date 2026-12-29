import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMunkerModel } from '../../models';
import { MunkerView } from '../munker-view';

canvasTest('stripes in front of the balls', () => createBalls(true));
// All the balls are one colour
canvasTest('without the stripes in front', () => createBalls(false));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createBalls(areStripesInFront: boolean): ReturnType<typeof MunkerView> {
    const model = createMunkerModel({ random: createRandom({ seed: 1 }) });
    model.areStripesInFront = areStripesInFront;
    return MunkerView({ model, size: 240 });
}
