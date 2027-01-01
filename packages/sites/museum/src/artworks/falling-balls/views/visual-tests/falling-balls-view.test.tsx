import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createFallingBallsModel } from '../../models';
import { FallingBallsView } from '../falling-balls-view';

pixiTest('balls among the bars, with one more bar being drawn', async () => {
    const model = createFallingBallsModel({ random: createRandom({ seed: 2 }) });
    model.ballsPerMinute = 80;
    model.startBar(0.15, 0.8);
    model.stretchBar(0.4, 0.9);
    const view = FallingBallsView({ model, width: 720, height: 540 });
    await advanceTime(3000, model, view);
    return view;
});
