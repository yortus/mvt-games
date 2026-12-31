import type { Container } from 'pixi.js';
import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createDripsModel } from '../../models';
import { DripsView } from '../drips-view';

pixiTest('the can over its third colour', (): Container => {
    const model = createDripsModel({ random: createRandom({ seed: 1 }), width: 380 / 280 });
    return DripsView({ model, width: 380, height: 280 });
});
