import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createMarblesModel } from '../../models';
import { MarblesView } from '../marbles-view';

pixiTest('some bridges open, and marbles on their way', async () => {
    const model = createMarblesModel({ total: 27 });
    model.dropsPerSecond = 3;
    const view = MarblesView({ model, width: 620, height: 540 });
    await advanceTime(1900, model, view);
    return view;
});
