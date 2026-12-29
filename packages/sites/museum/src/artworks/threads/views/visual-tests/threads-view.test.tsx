import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createThreadsModel, WAYS_TO_SORT } from '../../models';
import { ThreadsView } from '../threads-view';

canvasTest.each(WAYS_TO_SORT.map(({ name }, index) => ({ name, index })))('$name', async ({ index }) => {
    const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
    model.wayIndex = index;
    await advanceTime(20_000, model);
    return ThreadsView({ model, width: 420, height: 350 });
});
