import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createFrostModel } from '../../models';
import { FrostView } from '../frost-view';

canvasTest('half grown, with a breath on it', () => {
    const model = createFrostModel({ random: createRandom({ seed: 1 }), windowHeight: 1.25 });
    model.breatheOn(0.15, 0.6);
    return FrostView({ model, width: 240, height: 300 });
});
canvasTest('as the sun melts it', () => {
    const model = createFrostModel({ random: createRandom({ seed: 1 }), windowHeight: 1.25 });
    const thawing = { ...model, seconds: 1000, thaw: 0.5, version: 0, spineCount: model.spineCount };
    return FrostView({ model: thawing, width: 240, height: 300 });
});
