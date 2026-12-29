import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createEndlessFloorModel, FLOOR_TILINGS } from '../../models';
import { EndlessFloorView } from '../endless-floor-view';

const createModel = () => createEndlessFloorModel({ random: createRandom({ seed: 1 }) });

canvasTest('five-sided tiles, four to a corner', () => EndlessFloorView({ model: createModel(), width: 240, height: 240 }));

canvasTest('seven-sided tiles, slid by a drag', () => {
    const model = createModel();
    model.tiling = FLOOR_TILINGS[2];
    model.hold(0, 0);
    model.dragTo(0.4, -0.3);
    return EndlessFloorView({ model, width: 240, height: 240 });
});
