import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createCirclesModel } from '../../models';
import { CirclesView } from '../circles-view';

const createModel = () => createCirclesModel({ random: createRandom({ seed: 1 }), drawing: 'cat' });

canvasTest('a cat', () => CirclesView({ model: createModel(), width: 240, height: 240 }));

canvasTest('a sketch under way', () => {
    const model = createModel();
    model.startSketch(-0.6, -0.4);
    for (let i = 1; i <= 24; i++) model.continueSketch(-0.6 + i * 0.05, -0.4 + 0.7 * Math.sin(i / 5));
    return CirclesView({ model, width: 240, height: 240 });
});
