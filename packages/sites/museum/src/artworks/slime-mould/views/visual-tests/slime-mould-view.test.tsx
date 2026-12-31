import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createSlimeMouldModel } from '../../models';
import { SlimeMouldView } from '../slime-mould-view';

pixiTest('with paths between its crumbs', async () => {
    const model = createSlimeMouldModel({ random: createRandom({ seed: 1 }) });
    const view = SlimeMouldView({ model, width: 260, height: 260 });
    await advanceTime(5000, model, view);
    return view;
});
