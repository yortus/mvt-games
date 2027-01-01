import { expect, it } from 'vitest';
import { advanceTime } from '@mvtjs/pixi';
import { createRandom } from '@mvtjs/game-kit/random';
import { createSoapFilmModel, MAX_BUBBLES, type SoapFilmModel } from './soap-film-model';

it('leaves no two bubbles in the same place, and none off the sheet, however long it is stirred', async () => {
    const model = createSoapFilmModel({ random: createRandom({ seed: 1 }), sheetWidth: 1.5 });
    model.stir = 1;
    model.bubbleCount = MAX_BUBBLES;
    await advanceTime(60_000, model);
    let closest = Infinity;
    for (let i = 0; i < MAX_BUBBLES; i++) {
        const [x, y] = findMiddle(model, i);
        expect(x >= 0 && x <= 1.5 && y >= 0 && y <= 1).toBe(true);
        for (let j = 0; j < i; j++) {
            const [otherX, otherY] = findMiddle(model, j);
            closest = Math.min(closest, Math.hypot(x - otherX, y - otherY));
        }
    }
    expect(closest).toBeGreaterThan(0.05);
});

it('shrinks a popped bubble to nothing, and grows it again', async () => {
    const model = createSoapFilmModel({ random: createRandom({ seed: 1 }), sheetWidth: 1.5 });
    model.stir = 0;
    const [x, y] = findMiddle(model, 0);
    model.popAt(x, y);
    await advanceTime(200, model);
    expect(findPull(model, 0)).toBeLessThan(0);
    await advanceTime(5000, model);
    expect(findPull(model, 0)).toBeCloseTo(0, 9);
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function findMiddle({ bubbles }: SoapFilmModel, i: number): [x: number, y: number] {
    return [bubbles[i * 3], bubbles[i * 3 + 1]];
}

function findPull({ bubbles }: SoapFilmModel, i: number): number {
    return bubbles[i * 3 + 2];
}
