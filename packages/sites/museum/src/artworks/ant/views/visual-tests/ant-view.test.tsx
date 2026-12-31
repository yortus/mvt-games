import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createAntModel } from '../../models';
import { AntView } from '../ant-view';

pixiTest('close up, at the start', async () => {
    const model = createAntModel({ columns: 64, rows: 66 });
    const view = AntView({ model, width: 224, height: 232 });
    await advanceTime(2500, model, view);
    return view;
});

pixiTest('farther back, with nine rules', async () => {
    const model = createAntModel({ columns: 64, rows: 66 });
    model.rulesIndex = 2;
    model.speed = 3;
    const view = AntView({ model, width: 224, height: 232 });
    await advanceTime(12_000, model, view);
    return view;
});
