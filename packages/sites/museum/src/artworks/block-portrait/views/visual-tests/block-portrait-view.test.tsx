import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createBlockPortraitModel } from '../../models';
import { BlockPortraitView } from '../block-portrait-view';

pixiTest('from close by', () => createPortrait(0));
pixiTest('from far away', () => createPortrait(1));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createPortrait(distance: number): ReturnType<typeof BlockPortraitView> {
    const model = createBlockPortraitModel({ random: createRandom({ seed: 1 }) });
    model.distance = distance;
    return BlockPortraitView({ model, width: 300, height: 375 });
}
