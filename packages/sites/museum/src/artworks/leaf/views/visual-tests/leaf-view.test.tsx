import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createLeafModel } from '../../models';
import { LeafView } from '../leaf-view';

pixiTest('half grown', async () => {
    const model = createLeafModel({ random: createRandom({ seed: 1 }) });
    const view = LeafView({ model, width: 240, height: 300 });
    await advanceTime(3000, model, view);
    return view;
});
pixiTest('an oak leaf turning', async () => {
    const model = createLeafModel({ random: createRandom({ seed: 1 }) });
    const view = LeafView({ model, width: 240, height: 300 });
    model.shapeIndex = 1;
    model.autumn = 0.5;
    await advanceTime(8000, model, view);
    return view;
});
