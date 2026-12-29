import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMoireModel, type SheetPattern } from '../../models';
import { MoireView } from '../moire-view';

canvasTest('two sheets of lines', () => createSheets('lines'));
canvasTest('two sheets of circles', () => createSheets('circles'));
canvasTest('two sheets of dots', () => createSheets('dots'));

/** Draws it half its size on the wall, since the test's renderer works out every pixel on the CPU. */
function createSheets(pattern: SheetPattern): ReturnType<typeof MoireView> {
    const model = createMoireModel({ random: createRandom({ seed: 1 }) });
    model.pattern = pattern;
    return MoireView({ model, size: 240 });
}
