import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createThreadsModel, THREAD_COUNT, WAYS_TO_SORT } from './threads-model';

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
