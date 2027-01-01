import { createRandom } from '@mvtjs/game-kit/random';
import { describe, expect, it } from 'vitest';
import { listCrowdedFlashes } from '../../testing';
import { createFireModel, type FireModel } from './fire-model';

const STEP_MS = 50;

describe('a camp fire', () => {
    it('never lights the room with more than three flashes a second, even as it is lit, fed and put out', () => {
        const model = createFireModel({ random: createRandom({ seed: 3 }) });
        const lights: number[] = [];
        for (let ms = 0; ms < 12_000; ms += STEP_MS) {
            model.fuel = Math.floor(ms / 400) % 2;
            if (ms % 300 === 0) model.ignite(40 + ms / 200, 60);
            model.update(STEP_MS);
            lights.push(model.light);
        }
        expect(listCrowdedFlashes(lights, STEP_MS)).toEqual([]);
    });

    it('goes out without wood, and burns again where it is touched', () => {
        const model = createFireModel({ random: createRandom({ seed: 3 }) });
        model.fuel = 0;
        model.update(6_000);
        expect(findHottest(model)).toBe(0);
        model.ignite(80, 60);
        model.update(200);
        expect(findHottest(model)).toBeGreaterThan(0);
        model.update(10_000);
        expect(findHottest(model)).toBe(0);
    });
});

function findHottest({ heats }: FireModel): number {
    return Math.max(...heats);
}
