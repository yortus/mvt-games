import { expect, it } from 'vitest';
import { createSharpnessViewModel, FRAMES_TO_TIME, SHARPNESS_STEPS } from './sharpness-view-model';

/** Draws for a while on a device that takes `findFrameMs` for each frame, and returns the sharpness it ends with. */
function settle(findFrameMs: (share: number, frame: number) => number): number {
    const sharpness = createSharpnessViewModel();
    for (let i = 0; i < FRAMES_TO_TIME * (SHARPNESS_STEPS.length + 2); i++) sharpness.update(findFrameMs(sharpness.share, i));
    return sharpness.share;
}

it('stays sharp while frames are on time, whatever a few slow ones take', () => {
    expect(settle((_, frame) => (frame % 10 === 0 ? 50 : 16.7))).toBe(1);
});

it('draws less sharply until frames are on time, and then keeps to that', () => {
    expect(settle((share) => Math.max(16.7, 32 * share * share))).toBe(SHARPNESS_STEPS[1]);
    expect(settle((share) => Math.max(16.7, 50 * share))).toBe(SHARPNESS_STEPS[2]);
});

it('goes back to full sharpness if drawing less sharply does not help', () => {
    expect(settle(() => 33.3)).toBe(1);
});
