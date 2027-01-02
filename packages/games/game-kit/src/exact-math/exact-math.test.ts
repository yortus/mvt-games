import { describe, expect, it } from 'vitest';
import { createRandom } from '../random';
import { exactMath } from './exact-math';

const SAMPLES = 24_000;
/** How far from `Math`'s own answer one may be, as a share of it, or of 1 for a small one. */
const TOLERANCE = 1e-15;

describe('exact maths', () => {
    it('agrees with Math to about the last digit', () => {
        const random = createRandom({ seed: 1 });
        const worst = { sin: 0, cos: 0, atan2: 0, hypot: 0, exp: 0, log: 0 };
        for (let i = 0; i < SAMPLES; i++) {
            const x = random.between(-100, 100);
            const y = random.between(-100, 100);
            const note = (name: keyof typeof worst, actual: number, expected: number): void => {
                worst[name] = Math.max(worst[name], Math.abs(actual - expected) / Math.max(1, Math.abs(expected)));
            };
            note('sin', exactMath.sin(x), Math.sin(x));
            note('cos', exactMath.cos(x), Math.cos(x));
            note('atan2', exactMath.atan2(y, x), Math.atan2(y, x));
            note('hypot', exactMath.hypot(x, y), Math.hypot(x, y));
            note('exp', exactMath.exp(x / 10), Math.exp(x / 10));
            note('log', exactMath.log(Math.abs(x)), Math.log(Math.abs(x)));
        }
        for (const [name, error] of Object.entries(worst)) expect(error, name).toBeLessThan(TOLERANCE);
    });

    it('gives the answers Math does at the edges', () => {
        const edges = [0, -0, 1, -1, 1e-300, Infinity, -Infinity, NaN];
        const wrong: string[] = [];
        for (const x of edges) {
            for (const name of ['sin', 'cos', 'exp', 'log'] as const) if (!isClose(exactMath[name](x), Math[name](x))) wrong.push(`${name}(${x})`);
            for (const y of edges) if (!isClose(exactMath.atan2(y, x), Math.atan2(y, x))) wrong.push(`atan2(${y}, ${x})`);
        }
        for (const power of [-800, -740, 709, 800]) if (!isClose(exactMath.exp(power), Math.exp(power))) wrong.push(`exp(${power})`);
        expect(wrong).toEqual([]);
    });

    // A recording replays only if these never change, on any computer. If you change one on purpose, old recordings stop replaying
    it('gives the same bits as ever', () => {
        const random = createRandom({ seed: 2 });
        const answers = new Float64Array(SAMPLES);
        for (let i = 0; i < SAMPLES; i += 6) {
            const x = random.between(-10, 10);
            const y = random.between(-10, 10);
            answers.set([exactMath.sin(x), exactMath.cos(x), exactMath.atan2(y, x), exactMath.hypot(x, y), exactMath.exp(x), exactMath.log(Math.abs(x))], i);
        }
        let hash = 0x811c9dc5;
        for (const byte of new Uint8Array(answers.buffer)) hash = Math.imul(hash ^ byte, 0x01000193);
        expect(hash >>> 0).toBe(2736448430);
    });
});

/** Whether `actual` is `expected`, zeros' signs and all, or within the tolerance of it. */
function isClose(actual: number, expected: number): boolean {
    return Object.is(actual, expected) || (expected !== 0 && Math.abs(actual - expected) <= TOLERANCE * Math.max(Math.abs(expected), Number.MIN_VALUE / TOLERANCE));
}
