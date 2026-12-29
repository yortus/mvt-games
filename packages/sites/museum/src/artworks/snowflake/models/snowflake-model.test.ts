import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSnowflakeModel, MAX_SHARPNESS, MAX_STEPS, TRIANGLE_COUNT } from './snowflake-model';

it('fills its list of triangles exactly, and grows outward from its first one', () => {
    const model = createSnowflakeModel({ random: createRandom({ seed: 1 }), stepsGrown: MAX_STEPS });
    model.sharpness = 1;
    const { corners } = model;
    let area = 0;
    let flat = 0;
    for (let at = 0; at < TRIANGLE_COUNT * 6; at += 6) {
        const [ax, ay, bx, by, cx, cy] = corners.subarray(at, at + 6);
        const each = Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
        area += each;
        if (each < 1e-8) flat++;
    }
    // Any triangle left out would be flat. Grown for ever, the flake covers 8/5 of its first triangle, and no two of its triangles overlap
    const first = (3 * Math.sqrt(3)) / 4;
    const stillToGrow = 0.6 * (4 / 9) ** MAX_STEPS;
    expect(flat).toBe(0);
    expect(area / first).toBeCloseTo(1.6 - stillToGrow, 4);
});

it('stays inside its frame, however sharp its points are', () => {
    const model = createSnowflakeModel({ random: createRandom({ seed: 1 }), stepsGrown: MAX_STEPS });
    model.sharpness = MAX_SHARPNESS;
    let farthest = 0;
    for (let at = 0; at < model.corners.length; at += 2) farthest = Math.max(farthest, Math.hypot(model.corners[at], model.corners[at + 1]));
    expect(farthest).toBeLessThan(1.2);
});
