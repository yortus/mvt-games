import { pixiTest } from 'v-snap/pixi';
import { createWaterfallModel } from '../../models';
import { WaterfallView } from '../waterfall-view';

const SIZE = { width: 480, height: 384 };

pixiTest('by day', () => WaterfallView({ model: createWaterfallModel(), ...SIZE }));

// Every square with one of the water's numbers, with the rest gone dark
pixiTest('with one number picked out, at dusk', () => {
    const model = createWaterfallModel();
    model.timeIndex = 1;
    model.hold(90, 70);
    return WaterfallView({ model, ...SIZE });
});
