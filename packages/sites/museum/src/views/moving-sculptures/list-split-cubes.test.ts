import { describe, expect, it } from 'vitest';
import { createCubeFoxes, findCubePlace } from './create-cube-foxes';
import { listSplitCubes, type SplitCube } from './list-split-cubes';

describe('the fox in cubes', () => {
    const foxes = createCubeFoxes({ sizeCount: 5 });
    const splits = listSplitCubes({ foxes, fill: 0.94 });

    it('looks the same as one change ends and as the next begins, inside as well as out', () => {
        for (let i = 1; i < splits.length; i++) {
            const { count, side } = foxes[i];
            const ended = splits[i - 1].filter(({ isAfter }) => isAfter).map(({ apart, to }) => describeCube(count, side, apart, to));
            // All eight parts of each cube are there, and make one cube of its size
            const parts = new Map<string, number>();
            for (const { together, from } of splits[i].filter(({ isBefore }) => isBefore)) {
                const cube = describeCube(count, side, together, from);
                parts.set(cube, (parts.get(cube) ?? 0) + 1);
            }
            expect([...parts.keys()].sort()).toEqual(ended.sort());
            expect(new Set(parts.values())).toEqual(new Set([8]));
        }
    });

    it('keeps a cube whole all through a change if one of its sides is in the open at either end', () => {
        const broken = splits.map((cubes, i) => {
            const [larger, smaller] = [foxes[i], foxes[i + 1]];
            const { count, side } = smaller;
            const isSolid = (column: number, layer: number, row: number): boolean => (
                Math.min(column, layer, row) >= 0 && Math.max(column, layer, row) < count
                && smaller.colours[findCubePlace(count, column, layer, row) * 3] >= 0
                && larger.colours[findCubePlace(larger.count, column >> 1, layer >> 1, row >> 1) * 3] >= 0
            );
            const whole = new Set(cubes.filter(({ isBefore, isAfter }) => isBefore && isAfter).map(({ apart: [x, y, z] }) => (
                findCubePlace(count, Math.floor(x / side + count / 2), Math.floor(y / side), Math.floor(z / side + count / 2))
            )));
            let brokenCount = 0;
            for (let place = 0; place < count ** 3; place++) {
                const [column, row, layer] = [place % count, Math.floor(place / count) % count, Math.floor(place / count ** 2)];
                if (!isSolid(column, layer, row) || whole.has(place)) continue;
                const isHidden = [-1, 1].every((step) => isSolid(column + step, layer, row) && isSolid(column, layer + step, row) && isSolid(column, layer, row + step));
                if (!isHidden) brokenCount++;
            }
            return brokenCount;
        });
        expect(broken).toEqual(splits.map(() => 0));
    });
});

/** Names the cube of a size that a point is in, with its colour. */
function describeCube(count: number, side: number, [x, y, z]: SplitCube['apart'], colour: SplitCube['from']): string {
    const place = [Math.floor(x / side + count / 2), Math.floor(y / side), Math.floor(z / side + count / 2)];
    return `${place.join(' ')}: ${colour.join(' ')}`;
}
