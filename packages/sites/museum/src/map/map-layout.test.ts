import { describe, expect, it } from 'vitest';
import { MAP_FLOORS } from './map-layout';

describe('the map', () => {
    it('keeps every floor inside its own part of the map', () => {
        const outside = MAP_FLOORS.flatMap(({ name, area, shapes }) => shapes
            .filter((shape) => shape.some((at, i) => {
                const [low, size] = i % 2 === 0 ? [area.x, area.width] : [area.y, area.height];
                return at < low || at > low + size;
            }))
            .map((shape) => ({ name, shape })));
        expect(outside).toEqual([]);
    });
});
