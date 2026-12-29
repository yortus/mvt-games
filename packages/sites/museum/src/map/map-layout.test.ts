import { describe, expect, it } from 'vitest';
import { MAP_FLOORS } from './map-layout';

describe('the map', () => {
    it('keeps every floor inside its own part of the map', () => {
        const outside = MAP_FLOORS.flatMap(({ name, area, floors, stairs }) => [...floors, ...stairs]
            .filter((rect) => rect.x < area.x || rect.x + rect.width > area.x + area.width || rect.y < area.y || rect.y + rect.height > area.y + area.height)
            .map((rect) => ({ name, rect })));
        expect(outside).toEqual([]);
    });
});
