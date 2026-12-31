import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createWetPaperModel } from '../../models';
import { WetPaperView } from '../wet-paper-view';

pixiTest('two flowers, still wet', async (): Promise<Container> => {
    const model = createWetPaperModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(8000, model);
    return WetPaperView({ model, width: 375, height: 280 });
});
