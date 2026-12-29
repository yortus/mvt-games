import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createMandelbrotModel, DEEPEST_SPAN, WIDEST_SPAN } from './mandelbrot-model';

it('turns round before a shader runs out of digits, and falls toward a different place each time', () => {
    const model = createMandelbrotModel({ random: createRandom({ seed: 1 }), depth: 0 });
    const spans: number[] = [];
    const places: string[] = [];
    let wasDeep = false;
    for (let i = 0; i < 6000; i++) {
        model.update(100);
        spans.push(model.spanY);
        const isDeep = model.depth > 0.999;
        if (isDeep && !wasDeep) places.push(`${model.centreX.toFixed(3)} ${model.centreY.toFixed(3)}`);
        wasDeep = isDeep;
    }
    expect(Math.min(...spans)).toBeGreaterThanOrEqual(DEEPEST_SPAN * 0.999);
    expect(Math.max(...spans)).toBeLessThanOrEqual(WIDEST_SPAN);
    expect(places.length).toBeGreaterThan(3);
    expect(places.filter((place, i) => place === places[i - 1])).toEqual([]);
});
