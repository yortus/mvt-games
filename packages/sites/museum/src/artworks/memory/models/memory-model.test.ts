import { createRandom } from '@mvtjs/game-kit/random';
import { describe, expect, it } from 'vitest';
import { createMemoryModel, MEMORY_PARTS, type MemoryModel } from './memory-model';

describe('a town kept in a small memory', () => {
    it('mends whatever a visitor does to it, once it is left alone', () => {
        const model = createMemoryModel({ random: createRandom({ seed: 4 }) });
        const whole = readMemory(model);
        MEMORY_PARTS.forEach((_part, i) => {
            model.partIndex = i;
            for (let column = 0; column < 160; column += 3) model.disturbTown(column, 45);
            expect(readMemory(model)).not.toEqual(whole);
            model.scramble();
            // The water moves meanwhile, and is back where it began after eight steps
            for (let ms = 0; ms < 16_640; ms += 20) model.update(20);
            expect(readMemory(model)).toEqual(whole);
        });
    });

    it('is put right at once when a visitor asks, and the water flows on', () => {
        const model = createMemoryModel({ random: createRandom({ seed: 4 }) });
        const untouched = createMemoryModel({ random: createRandom({ seed: 4 }) });
        model.scramble();
        for (const each of [model, untouched]) each.update(1000);
        model.restore();
        expect(readMemory(model)).toEqual(readMemory(untouched));
    });
});

function readMemory({ shapes, places, colours }: MemoryModel): number[] {
    return [...shapes, ...places, ...colours];
}
