import { describe, expect, it } from 'vitest';
import { createCanvasCycle } from './create-canvas-cycle';

describe('the life of a painting', () => {
    it('is painted, rests, and is wiped off before the next one starts', () => {
        let blankCount = 0;
        const countBlank = (): void => {
            blankCount++;
        };
        const cycle = createCanvasCycle({ paintSeconds: 10, restSeconds: 5, startProgress: 0, onBlank: countBlank });
        const run = (seconds: number): void => {
            for (let ms = 0; ms < seconds * 1000; ms += 50) cycle.update(50);
        };
        run(10.1);
        expect(cycle.progress).toBe(1);
        run(4);
        expect(cycle.strength).toBe(1);
        run(1.5);
        expect(cycle.strength).toBeLessThan(1);
        expect(blankCount).toBe(0);
        run(1.5);
        expect(blankCount).toBe(1);
        expect(cycle.strength).toBe(1);
        expect(cycle.progress).toBeLessThan(0.2);
    });
});
