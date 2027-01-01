import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createRiverModel, MAX_POINTS } from './river-model';

describe('createRiverModel', () => {
    it('keeps crossing the valley from side to side, and cuts through its own loops', () => {
        const model = createRiverModel({ random: createRandom({ seed: 1 }), valleyLength: 1.333, riverWidth: 0.02 });
        let cuts = 0;
        const problems = new Set<string>();
        for (let i = 0; i < 6000; i++) {
            const before = model.pointCount;
            model.update(33);
            const { course, pointCount } = model;
            if (pointCount < before - 5) cuts++;
            if (pointCount >= MAX_POINTS - 1) problems.add('too long');
            if (course[0] > 0 || course[pointCount * 2 - 2] < 1.333) problems.add('stops short of an edge');
            if (course.some((value) => !Number.isFinite(value))) problems.add('not a number');
        }
        expect([...problems]).toEqual([]);
        expect(cuts).toBeGreaterThan(3);
    });
});
