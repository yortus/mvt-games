import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createDripsModel } from '../../models';
import { DripsView } from '../drips-view';

canvasTest('the can over its third colour', (): Container => {
    const model = createDripsModel({ random: createRandom({ seed: 1 }), width: 380 / 280 });
    return DripsView({ model, width: 380, height: 280 });
});
