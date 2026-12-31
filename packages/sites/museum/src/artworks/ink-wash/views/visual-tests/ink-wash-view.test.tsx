import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createInkWashModel } from '../../models';
import { InkWashView } from '../ink-wash-view';

pixiTest('the whole scene, with its seal', async (): Promise<Container> => {
    const model = createInkWashModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(12_000, model);
    return InkWashView({ model, width: 600, height: 240 });
});
