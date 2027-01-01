import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createTwoPensModel } from './two-pens-model';

it('begins a drawing where the visitor releases the pen', () => {
    const model = createTwoPensModel({ random: createRandom({ seed: 1 }), swungMs: 10_000 });
    model.holdPenAt(0.6, -0.5);
    model.update(1000);
    model.releasePen();
    expect(model.drawnLines).toBe(0);
    expect(model.paths[0][0]).toBeCloseTo(0.6);
    expect(model.paths[0][1]).toBeCloseTo(-0.5);
});

it('carries on the way that the visitor was moving the pen', () => {
    const model = createTwoPensModel({ random: createRandom({ seed: 1 }) });
    for (let x = 0; x <= 0.3; x += 0.04) {
        model.holdPenAt(x, 0.3);
        model.update(16);
    }
    model.releasePen();
    const [path] = model.paths;
    const reach = Math.max(...path.filter((_, i) => i % 2 === 0));
    expect(path[2]).toBeGreaterThan(path[0]);
    // Without a push, it would never go further out than where it started
    expect(reach).toBeGreaterThan(path[0] * 1.2);
});
