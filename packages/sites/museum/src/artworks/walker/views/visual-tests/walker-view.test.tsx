import { pixiTest } from 'v-snap/pixi';
import { advanceTime } from '@mvtjs/pixi';
import { createWalkerModel } from '../../models';
import { WalkerView } from '../walker-view';

pixiTest('walking along the beach', async () => {
    const model = createWalkerModel();
    const view = WalkerView({ model, width: 1080, height: 720 });
    await advanceTime(9000, model, view);
    return view;
});
