import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLoopsModel } from '../../models';
import { LoopsView } from '../loops-view';

pixiTest('a little out of step', async () => {
    const model = createLoopsModel({ random: createRandom({ seed: 2 }) });
    const view = LoopsView({ model, size: 600 });
    model.heldLoop = 1;
    model.turnBy(2.4);
    model.heldLoop = undefined;
    await advanceTime(300, model, view);
    return view;
});
