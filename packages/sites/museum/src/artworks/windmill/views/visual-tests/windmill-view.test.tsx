import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createWindmillModel, type MillLight } from '../../models';
import { WindmillView } from '../windmill-view';

pixiTest('an outline against the sky', () => createMill('silhouette'));
// The sails must be in the same place in both, or the outline would show which way the mill faces
pixiTest('facing toward the visitor', () => createMill('facing-toward'));
pixiTest('facing away from the visitor', () => createMill('facing-away'));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createMill(light: MillLight): ReturnType<typeof WindmillView> {
    const model = createWindmillModel({ random: createRandom({ seed: 1 }) });
    model.light = light;
    return WindmillView({ model, size: 240 });
}
