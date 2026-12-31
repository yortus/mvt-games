import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createFourColoursModel } from '../../models';
import { FourColoursView } from '../four-colours-view';

pixiTest('part way through', () => {
    const model = createFourColoursModel({ random: createRandom({ seed: 1 }) });
    return FourColoursView({ model, width: 290, height: 280 });
});

pixiTest('done, but with only three colours', async () => {
    const model = createFourColoursModel({ random: createRandom({ seed: 1 }) });
    const view = FourColoursView({ model, width: 290, height: 280 });
    model.colourCount = 3;
    model.speed = 20;
    while (!model.isDone) await advanceTime(500, model, view);
    await advanceTime(500, model, view);
    return view;
});
