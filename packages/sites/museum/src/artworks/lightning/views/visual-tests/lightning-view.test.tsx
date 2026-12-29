import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLightningModel } from '../../models';
import { LightningView } from '../lightning-view';

canvasTest('feeling its way down', () => createStormAt((model) => model.count > 220));
canvasTest('as it flashes', () => createStormAt((model) => model.flash > 0.5));

/** Brings a bolt down, and stops the storm once `isReady` says so. */
async function createStormAt(isReady: (model: ReturnType<typeof createLightningModel>) => boolean): Promise<Container> {
    const model = createLightningModel({ random: createRandom({ seed: 3 }) });
    model.strike(0.3);
    while (!isReady(model)) await advanceTime(20, model);
    return LightningView({ model, width: 280, height: 380 });
}
