import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createWetPaperModel } from '../../models';
import { WetPaperView } from '../wet-paper-view';

canvasTest('two flowers, still wet', async (): Promise<Container> => {
    const model = createWetPaperModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(8000, model);
    return WetPaperView({ model, width: 375, height: 280 });
});
