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

it('falls toward the very place that the visitor chooses, without a jump on the way', () => {
    const problems: string[] = [];
    for (const depth of [0, 0.3, 0.6, 0.95, 1]) {
        for (const [right, up] of [[0, 0], [0.3, 0.2], [-0.4, 0.4], [0.45, -0.45]]) {
            const model = createMandelbrotModel({ random: createRandom({ seed: 1 }), depth });
            const { spanY: startSpan, depth: startDepth } = model;
            const x = model.centreX + right * startSpan;
            const y = model.centreY + up * startSpan;
            const before = [model.centreX, model.centreY, model.spanY];
            model.fallToward(x, y);
            for (let ms = 0; ms < SETTLE_MS; ms += 16) {
                const { centreX, centreY, spanY } = model;
                const moved = Math.hypot(centreX - before[0], centreY - before[1]) / spanY;
                if (moved > 0.03 || Math.abs(Math.log(spanY / before[2])) > 0.03) problems.push(`jumped at ${depth}, ${right}, ${up}`);
                const lastSpan = before[2];
                before.splice(0, 3, centreX, centreY, spanY);
                // It comes to rest at the bottom, before it climbs out again
                if (ms > 3000 && moved === 0 && spanY === lastSpan) break;
                model.update(16);
            }
            if (Math.hypot(before[0] - x, before[1] - y) > startSpan / 100) problems.push(`missed at ${depth}, ${right}, ${up}`);
            if (model.depth < startDepth) problems.push(`climbed at ${depth}, ${right}, ${up}`);
        }
    }
    expect(problems).toEqual([]);
});

it('stops sooner where there is nothing more to see', () => {
    const findDepthOf = (x: number, y: number): number => {
        const model = createMandelbrotModel({ random: createRandom({ seed: 1 }), depth: 0 });
        model.fallToward(x, y);
        let deepest = 0;
        for (let ms = 0; ms < SETTLE_MS; ms += 16) {
            model.update(16);
            deepest = Math.max(deepest, model.depth);
        }
        return deepest;
    };
    // Well inside the set, well outside it, and on its edge
    expect(findDepthOf(-0.2, 0)).toBeLessThan(0.5);
    expect(findDepthOf(-1.6, 1)).toBeLessThan(0.5);
    expect(findDepthOf(-0.7436, 0.1318)).toBeGreaterThan(0.95);
});

/** Long enough to fall all the way and come to rest, but not to climb back out. */
const SETTLE_MS = 32_000;
