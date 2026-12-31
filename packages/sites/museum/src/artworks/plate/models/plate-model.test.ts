import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { advanceTime } from '@mvtjs/pixi';
import { createPlateModel, PLATE_NOTES, type PlateModel, STROKE_MS } from './plate-model';

describe('the plate', () => {
    it('gathers its sand on the lines that stay still', async () => {
        const model = createPlateModel({ random: createRandom({ seed: 4 }) });
        const before = measureShakingUnderSand(model);
        await advanceTime(STROKE_MS, model);
        expect(measureShakingUnderSand(model)).toBeLessThan(before / 4);
    });

    it('runs a still line under the finger, on every note', () => {
        const model = createPlateModel({ random: createRandom({ seed: 4 }) });
        model.touch(0.37, 0.61);
        const heights = PLATE_NOTES.map((_, i) => {
            model.noteIndex = i;
            return Math.abs(findHeight(model, 0.37, 0.61));
        });
        expect(Math.max(...heights)).toBeLessThan(0.01);
    });

    it('is bowed for as long as a finger is on it, and then left to rest', async () => {
        const model = createPlateModel({ random: createRandom({ seed: 4 }) });
        await advanceTime(STROKE_MS, model);
        const { strokeCount } = model;
        model.touch(0.5, 0.2);
        await advanceTime(2 * STROKE_MS + 100, model);
        expect(model.strokeCount).toBe(strokeCount + 3);
        model.letGo();
        await advanceTime(STROKE_MS + 1000, model);
        expect(model.strokeCount).toBe(strokeCount + 3);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the plate moves at a place, at most. */
function findHeight({ mix, noteIndex }: PlateModel, x: number, y: number): number {
    const { across, along } = PLATE_NOTES[noteIndex];
    const wave = (lines: number, at: number): number => Math.cos(lines * at * Math.PI);
    return mix[0] * wave(across, x) * wave(along, y) + mix[1] * wave(along, x) * wave(across, y);
}

function measureShakingUnderSand(model: PlateModel): number {
    let sum = 0;
    for (let i = 0; i < model.grains.length; i += 2) sum += Math.abs(findHeight(model, model.grains[i], model.grains[i + 1]));
    return sum;
}
