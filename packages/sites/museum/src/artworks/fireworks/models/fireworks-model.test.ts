import { describe, expect, it } from 'vitest';
import { createRandom } from '@mvtjs/game-kit/random';
import { listCrowdedFlashes } from '../../testing';
import { createFireworksModel, type FireworksModel, RISE_SECONDS } from './fireworks-model';

describe('the fireworks', () => {
    it('lights up as a firework bursts, and not while it climbs', () => {
        const model = createFireworksModel({ random: createRandom({ seed: 1 }) });
        model.launchesPerSecond = 0;
        model.launch(0.8, 0.3);
        // Whatever goes up by itself has only just started, so nothing but this one can burst first
        for (let ms = 0; ms < RISE_SECONDS * 1000 - 50; ms += 20) model.update(20);
        expect(model.brightness).toBe(0);
        for (let ms = 0; ms < 400; ms += 20) model.update(20);
        const lit = model.brightness;
        for (let ms = 0; ms < 8000; ms += 20) model.update(20);
        expect(lit).toBeGreaterThan(0.4);
        expect(model.brightness).toBeLessThan(0.02);
    });

    it.each([
        ['in the finale', (model: FireworksModel, i: number) => { if (i % 600 === 0) model.startFinale(); }],
        ['with someone touching it as fast as they can', (model: FireworksModel, i: number) => { if (i % 12 === 0) model.launch(0.8, 0.3); }],
        ['with a touch now and then', (model: FireworksModel, i: number) => { if (i % 21 === 0) model.launch(0.8, 0.3); }],
    ])('never flashes the room more than three times in a second, %s', (_, touch) => {
        const model = createFireworksModel({ random: createRandom({ seed: 1 }) });
        model.launchesPerSecond = 1.6;
        const brightnesses: number[] = [];
        for (let i = 0; i < 1800; i++) {
            touch(model, i);
            model.update(16);
            brightnesses.push(model.brightness);
        }
        expect(listCrowdedFlashes(brightnesses, 16)).toEqual([]);
    });
});
