import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createCamModel } from '../../models';
import { CamView } from '../cam-view';

pixiTest('an egg with a corner pulled out of it, and the line that it draws', async () => {
    const model = createCamModel();
    const view = CamView({ model, width: 820, height: 780 });
    await advanceTime(700, model, view);
    model.pullEdgeTo(-0.8, -0.1);
    await advanceTime(2100, model, view);
    return view;
});
