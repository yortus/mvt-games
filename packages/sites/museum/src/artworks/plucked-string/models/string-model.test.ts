import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createStringModel, FINGER_PLACES, POINT_COUNT, type StringModel } from './string-model';

describe('the string', () => {
    it('starts to move from just where it was let go, wherever that is', () => {
        for (const place of [0.1, 0.35, 0.8]) {
            const model = pluckAt(place);
            const corner = model.shape[Math.round(place * (POINT_COUNT - 1))];
            expect(corner).toBeGreaterThan(0.9);
            expect(corner).toBeLessThan(1.02);
        }
    });

    it('has no harmonic that is still at the place where it was plucked', () => {
        const { strengths } = pluckAt(1 / 3);
        expect(Math.max(strengths[2], strengths[5], strengths[8])).toBeLessThan(0.001);
        expect(Math.min(strengths[0], strengths[1], strengths[3])).toBeGreaterThan(0.1);
    });

    it('keeps only the harmonics that are still under the finger', () => {
        const model = pluckAt(0.13);
        model.fingerIndex = FINGER_PLACES.indexOf(3);
        for (let i = 0; i < 60; i++) model.update(20);
        const { strengths } = model;
        expect(Math.max(strengths[0], strengths[1], strengths[3])).toBeLessThan(0.01);
        expect(strengths[2]).toBeGreaterThan(0.05);
        // Three times as fast is an octave and a fifth higher
        expect(model.note - model.openNote).toBeCloseTo(19.02);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function pluckAt(place: number): StringModel {
    const model = createStringModel({ random: createRandom({ seed: 2 }) });
    model.pull(place, 1);
    model.pluck();
    return model;
}
