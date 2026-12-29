import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createClothModel } from '../../models';
import { ClothView } from '../cloth-view';

canvasTest('three rules, one after another', () => {
    const model = createClothModel({ random: createRandom({ seed: 1 }), columns: 42, rows: 44 });
    return ClothView({ model, width: 252, height: 279 });
});

canvasTest('a rule with an answer changed', async () => {
    const model = createClothModel({ random: createRandom({ seed: 1 }), columns: 42, rows: 44 });
    model.changeAnswer(7);
    await advanceTime(2500, model);
    return ClothView({ model, width: 252, height: 279 });
});
