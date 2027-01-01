import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPendulumsModel, PENDULUM_COUNT, type PendulumsModel, TRAIL_LENGTH } from './pendulums-model';

it('are gathered at the visitor\'s hand, and fall from there', () => {
    const model = createPendulumsModel({ random: createRandom({ seed: 1 }) });
    model.update(2000);
    const hand = { x: 0.9, y: -0.4 };
    model.holdTipsAt(hand.x, hand.y);
    model.update(1000);
    expect(findFarthest(model, hand)).toBeLessThan(model.spread);
    model.release();
    // At rest to begin with, so they've hardly moved a moment later
    model.update(17);
    expect(findFarthest(model, hand)).toBeLessThan(model.spread + 0.01);
    model.update(1000);
    expect(findFarthest(model, hand)).toBeGreaterThan(0.5);
});

/** Returns how far the farthest tip is from a place. */
function findFarthest({ trails, newestInTrail }: PendulumsModel, { x, y }: { readonly x: number; readonly y: number }): number {
    return Math.max(...Array.from({ length: PENDULUM_COUNT }, (_, i) => {
        const at = (i * TRAIL_LENGTH + newestInTrail) * 2;
        return Math.hypot(trails[at] - x, trails[at + 1] - y);
    }));
}
