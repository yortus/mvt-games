import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createThreadsModel, HAND_THREAD_COUNT, THREAD_COUNT, WAYS_TO_SORT } from './threads-model';

describe('the threads', () => {
    it.each(WAYS_TO_SORT.map(({ name }, index) => ({ name, index })))('end in the order of the rainbow, two at a time: $name', ({ index }) => {
        const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
        model.wayIndex = index;
        const { stepCount, places } = model;
        const placesAfter = (step: number): number[] => Array.from({ length: THREAD_COUNT }, (_, thread) => places[thread * (stepCount + 1) + step]);
        const inOrder = Array.from({ length: THREAD_COUNT }, (_, i) => i);
        expect(placesAfter(stepCount)).toEqual(inOrder);
        const problems: string[] = [];
        for (let step = 0; step < stepCount; step++) {
            const before = placesAfter(step);
            const after = placesAfter(step + 1);
            // Every thread that moves takes the place of one that takes its own
            if (before.some((place, thread) => after[before.indexOf(after[thread])] !== place)) problems.push(`step ${step}`);
        }
        expect(problems).toEqual([]);
    });
});

describe('the visitor\'s own tangle', () => {
    it('is in order after the fewest swaps that would do, and then each way sorts the same one', () => {
        const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
        model.sortByHand();
        const placeOf = (thread: number, step: number): number => model.places[thread * (model.stepCount + 1) + step];
        const tangled = Array.from({ length: model.threadCount }, (_, thread) => placeOf(thread, 0));
        for (let thread = 0; thread < model.threadCount; thread++) {
            expect(model.isHandSorted).toBe(false);
            const place = placeOf(thread, model.stepCount);
            if (place === thread) continue;
            model.holdThreadAt(place);
            model.moveThreadTo(thread);
            model.releaseThread();
            if (model.isHandSorted) break;
        }
        expect(model.isHandSorted).toBe(true);
        expect(model.handSwapCount).toBe(model.fewestSwaps);
        model.wayIndex = 2;
        expect(model.swapCount).toBe(model.waySwapCounts[2]);
        expect(tangled).toEqual(Array.from({ length: model.threadCount }, (_, thread) => placeOf(thread, 0)));
    });

    it('goes away once the visitor has', () => {
        const model = createThreadsModel({ random: createRandom({ seed: 1 }) });
        model.sortByHand();
        model.update(100);
        expect(model.threadCount).toBe(HAND_THREAD_COUNT);
        model.update(200_000);
        expect(model.isByHand).toBe(false);
        expect(model.threadCount).toBe(THREAD_COUNT);
    });
});
