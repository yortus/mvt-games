import { advanceTime } from '@mvtjs/pixi';
import { pixiTest } from 'v-snap/pixi';
import { createDemoModel } from '../../models';
import { DemoView, SCREEN_HEIGHT, SCREEN_WIDTH } from '../demo-view';

const SIZE = { width: SCREEN_WIDTH, height: SCREEN_HEIGHT, pixelArt: false };

pixiTest('before the first burst', SIZE, async () => {
    const model = createDemoModel();
    const view = DemoView({ model });
    await advanceTime(500, model, view);
    return view;
});

pixiTest('in full swing', SIZE, async () => {
    const model = createDemoModel();
    const view = DemoView({ model });
    await advanceTime(5000, model, view);
    return view;
});
