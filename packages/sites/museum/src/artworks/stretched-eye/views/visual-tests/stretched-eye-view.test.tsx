import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createStretchedEyeModel } from '../../models';
import { STRETCHED_EYE_VIEWPOINT } from '../../stretched-eye';
import { StretchedEyeView } from '../stretched-eye-view';

// Half its size on the wall, since the test's renderer works out every pixel on the CPU
pixiTest('from the front', () => StretchedEyeView({
    model: createStretchedEyeModel({ random: createRandom({ seed: 1 }) }), viewpoint: STRETCHED_EYE_VIEWPOINT, width: 400, height: 120,
}));
