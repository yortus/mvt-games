import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createLifeModel, LIFE_STARTS, type LifeModel } from './life-model';

describe('the game of life', () => {
    it('keeps a living square with two or three neighbours, and brings a dead one to life with three', () => {
        const model = createLifeModel({ random: createRandom({ seed: 1 }), columns: 24, rows: 18 });
        const before = listLiving(model);
        advance(model, 1);
        const expected = before.map((isAlive, i) => {
            let count = 0;
            for (let down = -1; down <= 1; down++) {
                for (let across = -1; across <= 1; across++) {
                    if (across === 0 && down === 0) continue;
                    // The edges join up
                    const row = (Math.floor(i / 24) + down + 18) % 18;
                    if (before[row * 24 + (((i % 24) + across + 24) % 24)]) count++;
                }
            }
            return count === 3 || (isAlive && count === 2);
        });
        expect(listLiving(model)).toEqual(expected);
    });

    it('has guns whose shots go on meeting without hitting anything else', () => {
        const model = createLifeModel({ random: createRandom({ seed: 1 }), columns: 240, rows: 100 });
        model.startIndex = LIFE_STARTS.indexOf('Guns');
        advance(model, 900);
        const living = listLiving(model);
        // The guns fire every thirty generations
        advance(model, 30);
        expect(listLiving(model)).toEqual(living);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function advance(model: LifeModel, generations: number): void {
    const end = model.generation + generations;
    while (model.generation < end) model.update(1000 / model.speed);
}

function listLiving({ lives }: LifeModel): boolean[] {
    return Array.from(lives, (life) => life > 0);
}
