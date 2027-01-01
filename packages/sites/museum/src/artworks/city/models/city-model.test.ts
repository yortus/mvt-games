import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { type CityModel, createCityModel, EVENING, MORNING } from './city-model';

describe('the city', () => {
    it('goes to bed, and is up again the next evening', () => {
        const city = createCityModel({ random: createRandom({ seed: 1 }) });
        city.hour = 20;
        wait(city, 5);
        const early = city.litShare;
        city.hour = 27;
        wait(city, 5);
        expect(city.litShare).toBeLessThan(early / 4);
        city.hour = MORNING - 0.01;
        wait(city, 1);
        expect(city.hour).toBeLessThan(EVENING + 1);
    });

    it('loses its power from here outward, and gets it all back', () => {
        const city = createCityModel({ random: createRandom({ seed: 1 }) });
        city.cutPower();
        wait(city, 2);
        const { darkReach } = city;
        expect(darkReach).toBeGreaterThan(0);
        expect(city.lightReach).toBe(0);
        // A second cut can't start while this one lasts
        city.cutPower();
        expect(city.darkReach).toBe(darkReach);
        wait(city, 60);
        expect(city.darkReach).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function wait(city: CityModel, seconds: number): void {
    for (let i = 0; i < seconds * 20; i++) city.update(50);
}
