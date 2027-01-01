import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createGaltonBoardModel } from '../../models';
import { GaltonBoardView } from '../galton-board-view';

pixiTest('a hill of balls, with more on their way down', async () => {
    const model = createGaltonBoardModel({ random: createRandom({ seed: 3 }) });
    const view = GaltonBoardView({ model, width: 760 });
    await advanceTime(45_000, model);
    await advanceTime(16, model, view);
    return view;
});
