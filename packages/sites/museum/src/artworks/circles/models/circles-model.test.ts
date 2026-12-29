import { expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createCirclesModel, CURVE_POINTS, MAX_CIRCLES } from './circles-model';

it('learns to draw what the visitor sketches', async () => {
    const model = createCirclesModel({ random: createRandom({ seed: 1 }) });
    model.circleCount = MAX_CIRCLES;
    // A square, drawn a little at a time
    const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5], [-0.5, -0.5]] as const;
    model.startSketch(...corners[0]);
    for (let side = 0; side < 4; side++) {
        for (let part = 0; part <= 1; part += 0.05) {
            model.continueSketch(
                corners[side][0] + (corners[side + 1][0] - corners[side][0]) * part, corners[side][1] + (corners[side + 1][1] - corners[side][1]) * part,
            );
        }
    }
    model.finishSketch();
    await advanceTime(3000, model);

    expect(model.drawing).toBe('yours');
    let farthestOff = 0;
    for (let i = 0; i < CURVE_POINTS; i++) {
        const distance = Math.max(Math.abs(model.curve[i * 2]), Math.abs(model.curve[i * 2 + 1]));
        farthestOff = Math.max(farthestOff, Math.abs(distance - 0.5));
    }
    expect(farthestOff).toBeLessThan(0.03);
});

it('ends its chain of circles on the curve', async () => {
    const model = createCirclesModel({ random: createRandom({ seed: 1 }) });
    await advanceTime(5000, model);
    const { joints, curve, circleCount, roundPart } = model;
    const point = roundPart * CURVE_POINTS;
    const before = Math.floor(point);
    const part = point - before;
    for (let axis = 0; axis < 2; axis++) {
        const onCurve = curve[before * 2 + axis] * (1 - part) + curve[before * 2 + 2 + axis] * part;
        expect(joints[circleCount * 2 + axis]).toBeCloseTo(onCurve, 2);
    }
});

it('takes no notice of a touch that is too short to be a sketch', () => {
    const model = createCirclesModel({ random: createRandom({ seed: 1 }), drawing: 'cat' });
    model.startSketch(0, 0);
    model.continueSketch(0.1, 0.1);
    model.finishSketch();
    expect(model.drawing).toBe('cat');
});
