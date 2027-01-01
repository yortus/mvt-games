import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createBalanceModel } from '../../models';
import { BalanceView, findPictureHeight } from '../balance-view';

pixiTest('upset by a touch', async (): Promise<Container> => {
    const model = createBalanceModel({ random: createRandom({ seed: 1 }), height: findPictureHeight(280, 330) });
    model.changeBlockAt(0.05, 0.05);
    await advanceTime(700, model);
    return BalanceView({ model, width: 280, height: 330 });
});
