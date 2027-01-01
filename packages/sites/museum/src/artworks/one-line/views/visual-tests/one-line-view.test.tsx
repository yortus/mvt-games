import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createOneLineModel } from '../../models';
import { OneLineView } from '../one-line-view';

const random = () => createRandom({ seed: 1 });

pixiTest('a thick line, part way through a fold', async () => {
    const model = createOneLineModel({ random: random(), folds: 2 });
    const view = OneLineView({ model, width: 240, height: 240 });
    model.folds = 2.6;
    await advanceTime(16, model, view);
    return view;
});
pixiTest('folded five times', () => OneLineView({ model: createOneLineModel({ random: random(), folds: 5 }), width: 240, height: 240 }));
