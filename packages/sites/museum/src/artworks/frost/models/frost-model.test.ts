import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createFrostModel, type FrostModel, MAX_SPINES } from './frost-model';

describe('createFrostModel', () => {
    it('has room for a whole window of frost', () => {
        for (let seed = 1; seed <= 6; seed++) {
            const model = createFrostModel({ random: createRandom({ seed }), windowHeight: 1.25 });
            expect(model.spineCount).toBeGreaterThan(3000);
            expect(model.spineCount).toBeLessThan(MAX_SPINES);
        }
    });

    it('melts under a breath, and closes over again', () => {
        const model = createFrostModel({ random: createRandom({ seed: 1 }), windowHeight: 1.25 });
        const before = countFrozenNear(model, 0.1, 0.5);
        expect(before).toBeGreaterThan(20);
        model.breatheOn(0.1, 0.5);
        expect(countFrozenNear(model, 0.1, 0.5)).toBe(0);
        for (let i = 0; i < 200; i++) model.update(100);
        expect(countFrozenNear(model, 0.1, 0.5)).toBeGreaterThanOrEqual(before);
    });

    it('thaws in the end, and starts again on a clear window', () => {
        const model = createFrostModel({ random: createRandom({ seed: 1 }), windowHeight: 1.25 });
        let mostThawed = 0;
        for (let i = 0; i < 2000 && (mostThawed === 0 || model.thaw > 0); i++) {
            model.update(100);
            mostThawed = Math.max(mostThawed, model.thaw);
        }
        expect(mostThawed).toBe(1);
        expect(model.seconds).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function countFrozenNear({ ends, times, spineCount, seconds }: FrostModel, x: number, y: number): number {
    let count = 0;
    for (let i = 0; i < spineCount; i++) {
        if (times[i] <= seconds && Math.hypot(ends[i * 2] - x, ends[i * 2 + 1] - y) < 0.1) count++;
    }
    return count;
}
