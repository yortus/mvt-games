import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createDotsModel } from '../../models';
import { DotsView } from '../dots-view';

pixiTest('all nine colours, just after a touch', async (): Promise<Container> => {
    const model = createDotsModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(30_000, model);
    model.scatter(0.35, 0.3);
    await advanceTime(400, model);
    return DotsView({ model, width: 600, height: 400 });
});
