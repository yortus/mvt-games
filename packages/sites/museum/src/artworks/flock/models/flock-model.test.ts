import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { BIRD_COUNT, createFlockModel, type FlockModel } from './flock-model';

describe('createFlockModel', () => {
    it('keeps the flock together, and nearly all of it in the picture', () => {
        const model = createFlockModel({ random: createRandom({ seed: 1 }), skyWidth: 1.333 });
        let fewestInSight = BIRD_COUNT;
        for (let i = 0; i < 900; i++) {
            model.update(33);
            if (i % 30 === 0) fewestInSight = Math.min(fewestInSight, countBirds(model, (x, y) => x > 0 && x < 1.333 && y > 0 && y < 0.9));
        }
        expect(fewestInSight).toBeGreaterThan(BIRD_COUNT * 0.6);
    });

    it('scatters from a hawk, which then leaves', () => {
        const model = createFlockModel({ random: createRandom({ seed: 1 }), skyWidth: 1.333 });
        const [x, y] = findMiddle(model);
        model.sendHawk(x, y);
        for (let i = 0; i < 60; i++) {
            model.sendHawk(...findMiddle(model));
            model.update(33);
        }
        expect(model.isHawkHere).toBe(true);
        expect(countBirds(model, (birdX, birdY) => Math.hypot(birdX - model.hawkX, birdY - model.hawkY) < 0.05)).toBeLessThan(BIRD_COUNT * 0.01);
        for (let i = 0; i < 400; i++) model.update(33);
        expect(model.isHawkHere).toBe(false);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function countBirds({ places }: FlockModel, isCounted: (x: number, y: number) => boolean): number {
    let count = 0;
    for (let i = 0; i < BIRD_COUNT; i++) if (isCounted(places[i * 2], places[i * 2 + 1])) count++;
    return count;
}

function findMiddle({ places }: FlockModel): [x: number, y: number] {
    let [x, y] = [0, 0];
    for (let i = 0; i < BIRD_COUNT; i++) {
        x += places[i * 2] / BIRD_COUNT;
        y += places[i * 2 + 1] / BIRD_COUNT;
    }
    return [x, y];
}
