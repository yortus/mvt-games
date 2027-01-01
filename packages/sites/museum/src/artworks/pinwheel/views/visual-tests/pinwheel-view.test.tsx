import { pixiTest } from 'v-snap/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPinwheelModel, type PinwheelModel } from '../../models';
import { PinwheelView } from '../pinwheel-view';

// With more answers, or more twist, the edges between the colours are so fine
// that a rounding error changes which answer some pixels reach. Each shader
// compiler rounds in its own way, so these use only three answers and a small twist
pixiTest('three answers, not twisted', () => createPinwheel(3, 0));
pixiTest('an answer moved, twisted a little', () => createPinwheel(3, 0.1, (model) => model.moveAnswerTo(0, 0.3, 0.5)));

/** Draws it a quarter of its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createPinwheel(answerCount: number, twist: number, change?: (model: PinwheelModel) => void): ReturnType<typeof PinwheelView> {
    const model = createPinwheelModel({ random: createRandom({ seed: 1 }) });
    model.answerCount = answerCount;
    model.twistTo(twist);
    change?.(model);
    return PinwheelView({ model, width: 120, height: 120 });
}
