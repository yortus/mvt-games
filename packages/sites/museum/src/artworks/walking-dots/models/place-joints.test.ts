import { describe, expect, it } from 'vitest';
import { JOINT_COUNT, placeJoints } from './place-joints';

const ANKLES = [6, 12];
const STEPS = 60;

describe('someone walking on the spot', () => {
    it('always has a foot on the ground, and never sinks into it', () => {
        const joints = new Float32Array(JOINT_COUNT * 3);
        const lowest: number[] = [];
        for (let step = 0; step < STEPS; step++) {
            placeJoints(joints, step / STEPS);
            lowest.push(Math.min(...ANKLES.map((ankle) => joints[ankle * 3 + 1])));
        }
        expect(Math.min(...lowest)).toBeCloseTo(0, 5);
        expect(Math.max(...lowest)).toBeCloseTo(0, 5);
    });

    it('moves the foot that is on the ground backward, as the ground would carry it', () => {
        const before = new Float32Array(JOINT_COUNT * 3);
        const after = new Float32Array(JOINT_COUNT * 3);
        const forwardSteps: number[] = [];
        for (let step = 0; step < STEPS; step++) {
            placeJoints(before, step / STEPS);
            placeJoints(after, (step + 1) / STEPS);
            const planted = ANKLES.filter((ankle) => before[ankle * 3 + 1] < 1e-5 && after[ankle * 3 + 1] < 1e-5);
            if (planted.some((ankle) => after[ankle * 3] > before[ankle * 3])) forwardSteps.push(step);
        }
        expect(forwardSteps).toEqual([]);
    });
});
