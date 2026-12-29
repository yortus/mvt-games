import { expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createPlanetModel } from './planet-model';

it('spins on after a push, and slows to its own speed', () => {
    const planet = createPlanetModel({ random: createRandom({ seed: 1 }) });
    const measureSpin = (): number => {
        const before = planet.turn;
        planet.update(20);
        return (planet.turn - before) / 0.02;
    };
    const own = measureSpin();
    planet.isHeld = true;
    for (let i = 0; i < 20; i++) {
        planet.turnBy(0.05, 0);
        planet.update(20);
    }
    planet.isHeld = false;
    expect(measureSpin()).toBeGreaterThan(5 * own);
    for (let i = 0; i < 1000; i++) planet.update(20);
    expect(measureSpin()).toBeCloseTo(own, 2);
});
