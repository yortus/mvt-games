import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createFlockModel } from '../../models';
import { FlockView } from '../flock-view';

pixiTest('with a hawk among them', async () => {
    const model = createFlockModel({ random: createRandom({ seed: 1 }), skyWidth: 4 / 3 });
    const view = FlockView({ model, width: 320, height: 240 });
    model.sendHawk(0.6, 0.4);
    await advanceTime(1500, model, view);
    return view;
});
