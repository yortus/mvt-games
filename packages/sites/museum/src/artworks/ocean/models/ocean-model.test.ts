import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { createOceanModel, type OceanModel, STRONGEST_WIND, WAVE_COUNT } from './ocean-model';

describe('the ocean', () => {
    it('raises short waves at once in a new wind, and long ones much later', () => {
        const ocean = createOceanModel({ random: createRandom({ seed: 1 }) });
        ocean.wind = 0;
        blow(ocean, 120);
        const calm = [findSize(ocean, 0), findSize(ocean, WAVE_COUNT - 1)];
        ocean.wind = STRONGEST_WIND;
        blow(ocean, 3);
        const soon = [findSize(ocean, 0), findSize(ocean, WAVE_COUNT - 1)];
        blow(ocean, 120);
        const inTheEnd = [findSize(ocean, 0), findSize(ocean, WAVE_COUNT - 1)];
        const shares = soon.map((size, i) => (size - calm[i]) / (inTheEnd[i] - calm[i]));
        expect(shares[0]).toBeLessThan(0.3);
        expect(shares[1]).toBeGreaterThan(0.8);
    });

    it('keeps the eye above the water in the strongest wind', () => {
        const ocean = createOceanModel({ random: createRandom({ seed: 2 }) });
        ocean.wind = STRONGEST_WIND;
        let least = Infinity;
        blow(ocean, 120, () => {
            let sea = 0;
            for (let i = 0; i < WAVE_COUNT; i++) sea += ocean.sizes[i * 3] * Math.sin(ocean.waves[i * 3 + 2]);
            least = Math.min(least, ocean.eyeHeight - sea);
        });
        expect(least).toBeGreaterThan(1);
    });
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function blow(ocean: OceanModel, seconds: number, check?: () => void): void {
    for (let i = 0; i < seconds * 10; i++) {
        ocean.update(100);
        check?.();
    }
}

function findSize({ sizes }: OceanModel, wave: number): number {
    return sizes[wave * 3];
}
