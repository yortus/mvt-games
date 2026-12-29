import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createFirefliesModel } from '../../models';
import { FirefliesView } from '../fireflies-view';

canvasTest('each in its own time', async (): Promise<Container> => {
    const model = createFirefliesModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(500, model);
    return FirefliesView({ model, width: 450, height: 300 });
});
