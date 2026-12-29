import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { listCrowdedFlashes } from '../../testing';
import { createLightningModel, GROUND_LEVEL, SKY_WIDTH } from './lightning-model';

describe('the lightning', () => {
    it('strikes close to where it was sent, with one unbroken way down', () => {
        const model = createLightningModel({ random: createRandom({ seed: 1 }) });
        model.boltsPerMinute = 0;
        const misses: number[] = [];
        for (const share of [0.1, 0.35, 0.6, 0.9]) {
            model.strike(share * SKY_WIDTH);
            for (let i = 0; i < 400; i++) model.update(16);
            const way = Array.from({ length: model.count }, (_, i) => i).filter((i) => model.shares[i] === 1);
            const last = way[way.length - 1];
            misses.push(Math.abs(model.ends[last * 2] - share * SKY_WIDTH));
            expect(model.ends[last * 2 + 1]).toBeCloseTo(GROUND_LEVEL);
            expect(way.slice(1).filter((each, i) => model.starts[each * 2 + 1] !== model.ends[way[i] * 2 + 1])).toEqual([]);
        }
        expect(Math.max(...misses)).toBeLessThan(0.05);
    });

    it('never flashes more than three times in a second, however often someone touches it', () => {
        const model = createLightningModel({ random: createRandom({ seed: 1 }) });
        const flashes: number[] = [];
        for (let i = 0; i < 2000; i++) {
            model.strike(0.4);
            model.update(16);
            flashes.push(model.flash);
        }
        expect(Math.max(...flashes)).toBeGreaterThan(0.8);
        expect(listCrowdedFlashes(flashes, 16)).toEqual([]);
    });
});
