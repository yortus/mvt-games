import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createWalkingDotsModel, type DotArrangement } from '../../models';
import { WalkingDotsView } from '../walking-dots-view';

pixiTest('someone walking', () => createWalker('walking'));
pixiTest('someone walking upside down', () => createWalker('upside-down'));
pixiTest('the dots scrambled', () => createWalker('scrambled'));

function createWalker(arrangement: DotArrangement): ReturnType<typeof WalkingDotsView> {
    const model = createWalkingDotsModel({ random: createRandom({ seed: 1 }) });
    model.arrangement = arrangement;
    return WalkingDotsView({ model, size: 240 });
}
