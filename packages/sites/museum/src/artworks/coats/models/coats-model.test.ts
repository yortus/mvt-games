import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { COATS_TO_CHOOSE, type CoatsModel, createCoatsModel } from './coats-model';

describe('createCoatsModel', () => {
    it('grows spots at one end of the balance, and joins them up toward the other', () => {
        const [spots, stripes, net] = [0.1, 0.5, 0.88].map((balance) => countPatches(growCoat(balance)));
        expect(spots).toBeGreaterThan(stripes);
        expect(stripes).toBeGreaterThan(net);
    });

    it('settles, and grows again from a new spot', () => {
        const model = growCoat(COATS_TO_CHOOSE[0].balance);
        let version = -1;
        for (let i = 0; i < 3000 && model.version !== version; i++) {
            ({ version } = model);
            model.update(40);
        }
        expect(model.version).toBe(version);
        model.startSpot(20, 20);
        const { version: touched } = model;
        model.update(100);
        expect(model.version).toBeGreaterThan(touched);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function growCoat(balance: number): CoatsModel {
    const model = createCoatsModel({ random: createRandom({ seed: 1 }), columns: 50, rows: 50 });
    model.balance = balance;
    for (let i = 0; i < 900; i++) model.update(33);
    return model;
}

/** Counts the patches of colour that don't touch each other. */
function countPatches({ colours, columns }: CoatsModel): number {
    const seen = new Set<number>();
    let count = 0;
    for (let start = 0; start < colours.length; start++) {
        if (colours[start] < 0 || seen.has(start)) continue;
        count++;
        const waiting = [start];
        seen.add(start);
        for (let at = waiting.pop(); at !== undefined; at = waiting.pop()) {
            const column = at % columns;
            for (const next of [at - columns, at + columns, column > 0 ? at - 1 : -1, column < columns - 1 ? at + 1 : -1]) {
                if (next < 0 || next >= colours.length || colours[next] < 0 || seen.has(next)) continue;
                seen.add(next);
                waiting.push(next);
            }
        }
    }
    return count;
}
