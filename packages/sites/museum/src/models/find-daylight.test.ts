import { describe, expect, it } from 'vitest';
import { FIRST_FLOOR, GALLERIES, HUNG_ARTWORKS, START } from '../data';
import { createMuseumModel } from './museum-model';

describe('the daylight', () => {
    // Along each corridor, and up to its gallery's doorway
    it.each<[string, number, (readonly [x: number, z: number])[]]>([
        ['the Night Room', 0, [[-7, -10.5], [-7, -12], [-7, -14], [-7, -16], [-5.5, -18]]],
        ['Film', FIRST_FLOOR, [[6.5, -10.5], [6.5, -11.8], [9, -11.8], [12, -11.8], [15, -11.8], [15, -13]]],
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
        expect(dark).toEqual(['Night Room', 'Film']);
        expect(createMuseumModel({ start: START }).daylight).toBe(1);
    });
});
