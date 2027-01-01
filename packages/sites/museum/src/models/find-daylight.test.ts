import { describe, expect, it } from 'vitest';
import { FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, LOWER_FLOOR, START } from '../data';
import { createMuseumModel } from './museum-model';

/** Round the middle of the bend on the way to the Night Room, a tenth of the way at a time. */
const ROUND_THE_BEND = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((step) => {
    const angle = (step / 10) * (Math.PI / 2);
    return [5 - 5 * Math.cos(angle), -15.9 - 5 * Math.sin(angle)] as const;
});

describe('the daylight', () => {
    // Along each corridor, and up to its gallery's doorway
    it.each<[string, number, (readonly [x: number, z: number])[]]>([
        ['the Night Room', 0, [[0, -13], [0, -14.5], [0, -15.9], ...ROUND_THE_BEND, [5.1, -20.9]]],
        ['Pixels', LOWER_FLOOR, [[-6, -2], [-7, -2], [-8.5, -2], [-10, -2], [-10, -3.5], [-10, -5], [-10, -6.7], [-11, -6.7]]],
        ['Film', FIRST_FLOOR, [[7, -4.9], [8.5, -4.9], [10, -4.9], [12, -4.9], [15, -4.9], [15, -6]]],
    ])('fades on the way to %s, a little with every step, and is gone by the doorway', (_gallery, floor, way) => {
        const lights = way.map(([x, z]) => createMuseumModel({ start: { x, z, floor, heading: 0 } }).daylight);
        expect(lights).toEqual([...lights].sort((a, b) => b - a));
        expect(lights[0]).toBeGreaterThan(0.9);
        expect(lights[lights.length - 1]).toBeLessThan(0.1);
    });

    it('never shines on a picture in the dark', () => {
        const inside = HUNG_ARTWORKS.filter((hung) => hung.isInTheDark).map(({ area, floor }) => (
            createMuseumModel({ start: { x: area.x + area.normalX * 1.5, z: area.z + area.normalZ * 1.5, floor, heading: 0 } }).daylight
        ));
        expect(new Set(inside)).toEqual(new Set([0]));
    });

    it('reaches every other gallery', () => {
        const dark = GALLERIES.filter((gallery) => createMuseumModel({ start: gallery.arrival }).daylight < 1).map((gallery) => gallery.name);
        expect(dark).toEqual(['Night Room', 'Film', 'Pixels']);
        expect(createMuseumModel({ start: START }).daylight).toBe(1);
    });
});
