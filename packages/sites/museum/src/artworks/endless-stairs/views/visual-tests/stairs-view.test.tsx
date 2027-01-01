import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createStairsModel } from '../../models';
import { StairsView } from '../stairs-view';

pixiTest('the ball on its way from the last stair to the first', async () => {
    const model = createStairsModel({ random: createRandom({ seed: 2 }) });
    const view = StairsView({ model, width: 640, height: 600 });
    model.hopTo(11);
    await advanceTime(500, model, view);
    model.hopTo(0);
    await advanceTime(160, model, view);
    return view;
});
