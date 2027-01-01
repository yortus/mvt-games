import { pixiTest } from 'v-snap/pixi';
import { createFewColoursModel } from '../../models';
import { FewColoursView } from '../few-colours-view';

const SIZE = { width: 480, height: 384 };

// Four colours, scattered, with the glass over the boat
pixiTest('with four colours, through the magnifying glass', () => {
    const model = createFewColoursModel();
    model.doublings = 2;
    model.update(1000);
    model.holdGlass(56, 62);
    return FewColoursView({ model, ...SIZE });
});
