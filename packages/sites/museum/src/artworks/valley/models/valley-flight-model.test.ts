import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createValleyFlightModel, type ValleyFlightModel } from './valley-flight-model';
import { createValleyLand, HIGHEST_LAND, LAND_LENGTH, LAND_WIDTH } from './valley-land';

const TICK_MS = 1000 / 30;

describe('the land', () => {
    const lands = [1, 2, 3, 4].map((seed) => createValleyLand({ random: createRandom({ seed }) }));

    it('joins up at its edges, so that nothing jumps as it repeats', () => {
        const [land] = lands;
        let steepest = 0;
        for (let i = 0; i < LAND_LENGTH; i++) steepest = Math.max(steepest, Math.abs(land.heightAt(LAND_WIDTH - 1, i) - land.heightAt(LAND_WIDTH, i)));
        for (let i = 0; i < LAND_WIDTH; i++) steepest = Math.max(steepest, Math.abs(land.heightAt(i, LAND_LENGTH - 1) - land.heightAt(i, LAND_LENGTH)));
        expect(steepest).toBeLessThan(5);
    });

    it('has water all the way along the river, and mountains beside it', () => {
        for (const land of lands) {
            const river = Array.from({ length: LAND_LENGTH }, (_, z) => land.heightAt(land.riverAt(z), z));
            expect(Math.max(...river)).toBeLessThan(0);
            const highest = land.heights.reduce((most, height) => Math.max(most, height), 0);
            expect(highest).toBeGreaterThan(0.6 * HIGHEST_LAND);
        }
    });
});

describe('the flight', () => {
    it('keeps to the river by itself, clear of the ground', () => {
        const strays: string[] = [];
        for (let seed = 1; seed <= 6; seed++) {
            const flight = createValleyFlightModel({ random: createRandom({ seed }) });
            flight.speed = 1;
            fly(flight, 60, () => {
                const { x, y, z, land } = flight;
                if (findDistanceToRiver(flight) > 25) strays.push(`${seed}: far from the river at ${z.toFixed(0)}`);
                if (y < land.heightAt(x, z) + 4 - 1e-9) strays.push(`${seed}: too low at ${z.toFixed(0)}`);
            });
        }
        expect(strays).toEqual([]);
    });

    it('climbs over the mountains if the visitor steers into them, and finds its way back', () => {
        const flight = createValleyFlightModel({ random: createRandom({ seed: 2 }) });
        const low = flight.y;
        let highest = 0;
        flight.steering = 1;
        fly(flight, 3);
        expect(flight.heading).toBeGreaterThan(0.5);
        expect(flight.bank).toBeGreaterThan(0.1);
        flight.steering = 0;
        fly(flight, 5, () => {
            highest = Math.max(highest, flight.y);
        });
        expect(highest).toBeGreaterThan(low + 5);
        flight.steering = undefined;
        fly(flight, 40);
        expect(findDistanceToRiver(flight)).toBeLessThan(25);
        expect(Math.abs(flight.heading)).toBeLessThan(1.2);
    });

    it('stays as it is when no time passes', () => {
        const flight = createValleyFlightModel({ random: createRandom({ seed: 1 }) });
        fly(flight, 1);
        const { x, y, z, heading, pitch, bank, dayTime } = flight;
        flight.update(0);
        expect([flight.x, flight.y, flight.z, flight.heading, flight.pitch, flight.bank, flight.dayTime]).toEqual([x, y, z, heading, pitch, bank, dayTime]);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function fly(flight: ValleyFlightModel, seconds: number, check?: () => void): void {
    for (let ms = 0; ms < seconds * 1000; ms += TICK_MS) {
        flight.update(TICK_MS);
        check?.();
    }
}

function findDistanceToRiver({ x, z, land }: ValleyFlightModel): number {
    const across = x - land.riverAt(z);
    return Math.abs(across - Math.round(across / LAND_WIDTH) * LAND_WIDTH);
}
