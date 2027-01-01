import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLandscapeModel } from '../../models';
import { LandscapeView } from '../landscape-view';

pixiTest('autumn, with the smallest brush at work', async (): Promise<Container> => {
    const model = createLandscapeModel({ random: createRandom({ seed: 1 }) });
    model.seasonIndex = 2;
    await advanceTime(35_000, model);
    return LandscapeView({ model, width: 480, height: 320 });
});
