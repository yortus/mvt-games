import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createJellyfishModel } from '../../models';
import { JellyfishView } from '../jellyfish-view';

canvasTest('in the dark', () => createWaterAt(0));
canvasTest('by day', () => createWaterAt(1));

function createWaterAt(daylight: number): Container {
    const model = createJellyfishModel({ random: createRandom({ seed: 1 }), waterWidth: 4 / 3 });
    model.daylight = daylight;
    return JellyfishView({ model, width: 320, height: 240 });
}
