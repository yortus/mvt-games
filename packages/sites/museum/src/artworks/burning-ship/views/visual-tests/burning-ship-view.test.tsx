import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { type BurningShipModel, createBurningShipModel } from '../../models';
import { BurningShipView } from '../burning-ship-view';

canvasTest('the flagship', () => createBurningShip(() => {}));
canvasTest('sailing by moonlight', () => createBurningShip((model) => {
    model.sky = 'moon';
    model.sailOn();
    model.update(6000);
}));

/** Draws it a quarter of its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createBurningShip(arrange: (model: BurningShipModel) => void): ReturnType<typeof BurningShipView> {
    const model = createBurningShipModel({ random: createRandom({ seed: 1 }) });
    arrange(model);
    return BurningShipView({ model, width: 160, height: 120 });
}
