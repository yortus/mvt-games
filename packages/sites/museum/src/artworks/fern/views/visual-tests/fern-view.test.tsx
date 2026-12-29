import type { Container } from 'pixi.js';
import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createFernModel } from '../../models';
import { FernView } from '../fern-view';

canvasTest('its first dots', () => createFernAged(3000));
canvasTest('grown', () => createFernAged(60_000));

canvasTest('bent by one of its leaves', () => {
    const model = createFernModel({ random: createRandom({ seed: 1 }), ageMs: 60_000 });
    model.holdLeafNear(2.2, 3.6);
    model.moveLeafTo(1.6, 5.2);
    model.update(16);
    return FernView({ model, width: 240, height: 300 });
});

function createFernAged(ageMs: number): Container {
    return FernView({ model: createFernModel({ random: createRandom({ seed: 1 }), ageMs }), width: 240, height: 300 });
}
