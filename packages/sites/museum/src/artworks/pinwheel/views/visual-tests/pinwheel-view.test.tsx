import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPinwheelModel, type PinwheelModel } from '../../models';
import { PinwheelView } from '../pinwheel-view';

canvasTest('five answers, twisted', () => createPinwheel(5, 0.4));
canvasTest('three answers, not twisted', () => createPinwheel(3, 0));
canvasTest('an answer moved', () => createPinwheel(4, 0.2, (model) => model.moveAnswerTo(0, 0.3, 0.5)));

/** Draws it a quarter of its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createPinwheel(answerCount: number, twist: number, change?: (model: PinwheelModel) => void): ReturnType<typeof PinwheelView> {
    const model = createPinwheelModel({ random: createRandom({ seed: 1 }) });
    model.answerCount = answerCount;
    model.twistTo(twist);
    change?.(model);
    return PinwheelView({ model, width: 120, height: 120 });
}
