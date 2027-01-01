import { createRandom } from '@mvtjs/game-kit/random';
import { pixiTest } from 'v-snap/pixi';
import { createMemoryModel } from '../../models';
import { MemoryView } from '../memory-view';

pixiTest('with its windows disturbed', () => {
    const model = createMemoryModel({ random: createRandom({ seed: 2 }) });
    // A window of the cream house on the left
    for (let row = 41; row < 47; row++) model.disturbTown(27, row);
    return MemoryView({ model, width: 480, height: 384 });
});
