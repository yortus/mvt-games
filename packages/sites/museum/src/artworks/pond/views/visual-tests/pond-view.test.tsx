import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createPondModel } from '../../models';
import { PondView } from '../pond-view';

pixiTest('in the rain', async () => {
    const model = createPondModel({ random: createRandom({ seed: 1 }) });
    const view = PondView({ model, width: 280, height: 280 });
    model.rain = 1;
    await advanceTime(1200, model, view);
    return view;
});
