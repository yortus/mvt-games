import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { type BalanceModel, BLOCK_COUNT, createBalanceModel } from './balance-model';

const HEIGHT = 1.05;

function run(model: BalanceModel, seconds: number): void {
    for (let ms = 0; ms < seconds * 1000; ms += 25) model.update(25);
}

describe('the balance', () => {
    it('is found again after a block changes, whatever the picture', () => {
        const tilts: number[] = [];
        let most = 0;
        for (let seed = 1; seed <= 12; seed++) {
            const model = createBalanceModel({ random: createRandom({ seed }), height: HEIGHT });
            model.restlessness = 0;
            model.changeBlockAt(0.05, 0.05);
            run(model, 0.8);
            most = Math.max(most, Math.abs(model.tilt));
            run(model, 14);
            tilts.push(Math.abs(model.tilt));
        }
        expect(most).toBeGreaterThan(0.15);
        expect(Math.max(...tilts)).toBeLessThan(0.05);
    });

    it('fills the whole picture with its blocks, even after a shake', () => {
        const model = createBalanceModel({ random: createRandom({ seed: 2 }), height: HEIGHT });
        model.shake();
        run(model, 1);
        let area = 0;
        for (let i = 0; i < BLOCK_COUNT; i++) {
            expect(Math.min(model.places[i * 4 + 2], model.places[i * 4 + 3])).toBeGreaterThan(0);
            area += model.places[i * 4 + 2] * model.places[i * 4 + 3];
        }
        expect(area).toBeCloseTo(HEIGHT, 4);
    });
});
