import { canvasTest } from 'v-snap';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createThreadsModel, type ThreadsModel, WAYS_TO_SORT } from '../../models';
import { ThreadsView } from '../threads-view';

canvasTest.each(WAYS_TO_SORT.map(({ name }, index) => ({ name, index })))('$name', async ({ index }) => {
    const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
    model.wayIndex = index;
    await advanceTime(20_000, model);
    return ThreadsView({ model, width: 420, height: 350 });
});

canvasTest('a thread in the visitor\'s hand', () => {
    const model = createTangleByHand();
    swapThreads(model, 2, 7);
    swapThreads(model, 0, 9);
    model.holdThreadAt(4);
    model.moveThreadTo(8.6);
    return ThreadsView({ model, width: 420, height: 350 });
});

canvasTest('sorted by hand', () => {
    const model = createTangleByHand();
    for (let place = 0; place < model.threadCount && !model.isHandSorted; place++) {
        const { places, stepCount } = model;
        swapThreads(model, places[place * (stepCount + 1) + stepCount], place);
    }
    return ThreadsView({ model, width: 420, height: 350 });
});

function createTangleByHand(): ThreadsModel {
    const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
    model.sortByHand();
    return model;
}

function swapThreads(model: ThreadsModel, from: number, to: number): void {
    model.holdThreadAt(from);
    model.moveThreadTo(to);
    model.releaseThread();
}
