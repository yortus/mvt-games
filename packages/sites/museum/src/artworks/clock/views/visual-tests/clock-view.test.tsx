import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createClockModel } from '../../models';
import { ClockView } from '../clock-view';

pixiTest('a tooth resting on the anchor, as the pendulum swings', async () => {
    const model = createClockModel();
    const view = ClockView({ model, width: 640, height: 930 });
    await advanceTime(3300, model, view);
    return view;
});
