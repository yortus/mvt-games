import { describe, expect, it } from 'vitest';
import { createFewColoursModel, type FewColoursModel, MIXINGS, MOST_DOUBLINGS } from './few-colours-model';
import { paintSunset, SUNSET_COLUMNS } from './paint-sunset';

/** How large a patch the eye blends into one colour, in squares. */
const PATCH = 8;

describe('a picture with few colours', () => {
    it('comes closer to the real one, from a few steps back, with more colours, and when they are mixed', () => {
        const model = createFewColoursModel();
        const measureAt = (doublings: number, mixing: typeof MIXINGS[number]): number => {
            model.mixingIndex = MIXINGS.indexOf(mixing);
            model.doublings = doublings;
            model.update(1000);
            return measureWrong(model);
        };
        const unmixed = [1, 3, 5].map((doublings) => measureAt(doublings, 'None'));
        const scattered = [1, 3, 5].map((doublings) => measureAt(doublings, 'Scattered'));
        expect(unmixed).toEqual([...unmixed].sort((a, b) => b - a));
        expect(scattered.filter((wrong, i) => wrong > 0.95 * unmixed[i])).toEqual([]);
        expect(measureAt(MOST_DOUBLINGS, 'None')).toBeLessThan(0.02);
    });
});

/** Returns how far off the picture's colours are, on average, when each patch of it blends into one. */
function measureWrong({ painted }: FewColoursModel): number {
    const real = paintSunset();
    const sums = new Map<number, [number, number, number]>();
    for (let i = 0; i < real.length / 3; i++) {
        const patch = Math.floor(Math.floor(i / SUNSET_COLUMNS) / PATCH) * 1000 + Math.floor((i % SUNSET_COLUMNS) / PATCH);
        const sum = sums.get(patch) ?? [0, 0, 0];
        for (let part = 0; part < 3; part++) sum[part] += painted[i * 3 + part] - real[i * 3 + part];
        sums.set(patch, sum);
    }
    const wrongs = [...sums.values()].map((sum) => Math.hypot(...sum) / PATCH ** 2);
    return wrongs.reduce((total, wrong) => total + wrong, 0) / wrongs.length;
}
