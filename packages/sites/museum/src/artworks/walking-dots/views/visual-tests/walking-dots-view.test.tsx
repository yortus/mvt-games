import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createWalkingDotsModel, type DotArrangement } from '../../models';
import { WalkingDotsView } from '../walking-dots-view';

canvasTest('someone walking', () => createWalker('walking'));
canvasTest('someone walking upside down', () => createWalker('upside-down'));
canvasTest('the dots scrambled', () => createWalker('scrambled'));

function createWalker(arrangement: DotArrangement): ReturnType<typeof WalkingDotsView> {
    const model = createWalkingDotsModel({ random: createRandom({ seed: 1 }) });
    model.arrangement = arrangement;
    return WalkingDotsView({ model, size: 240 });
}
