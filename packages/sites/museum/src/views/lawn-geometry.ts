import { Geometry3D } from '@pixi/3d';
import { type Extent, type FloorPoint, type FramedArea, GLASS_FLOOR, GLASS_HOLE_HALF_WIDTH, listOutline, NIGHT_PIT_RADIUS, NIGHT_ROOM_MIDDLE, NORTH_END, STAIR_HOLE, STAIRWELL } from '../data';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the lawn, which lies flat round the middle of the museum. It has
 * holes in it, one for each place that a visitor can look down past the
 * ground: the Night Room's floor, the atrium's glass floor, and the two
 * flights of stairs to the lower floor.
 */
export function createLawnGeometry(): Geometry3D {
    const positions: number[] = [];
    const indices: number[] = [];
    // In strips from north to south, cut at every corner of a hole. So each side of a hole crosses a whole strip, and is straight there
    const lines = [...new Set([-LAWN_REACH, LAWN_REACH, ...HOLES.flatMap((hole) => hole.map(({ z }) => z))])].sort((a, b) => a - b);
    for (let i = 1; i < lines.length; i++) {
        const [north, south] = [lines[i - 1], lines[i]];
        if (south - north < 1e-6) continue;
        // Where each hole is along the strip's two edges, from west to east, measured a hair inside the strip
        const gaps = HOLES
            .map((hole) => [measureAcross(hole, north + SLIVER * (south - north)), measureAcross(hole, south - SLIVER * (south - north))] as const)
            .filter((gap): gap is readonly [Extent, Extent] => gap[0] !== undefined && gap[1] !== undefined)
            .sort((a, b) => a[0][0] - b[0][0]);
        let from: Extent = [-LAWN_REACH, -LAWN_REACH];
        for (const [atNorth, atSouth] of gaps) {
            addStrip(north, south, from, [atNorth[0], atSouth[0]]);
            from = [atNorth[1], atSouth[1]];
        }
        addStrip(north, south, from, [LAWN_REACH, LAWN_REACH]);
    }
    const count = positions.length / 3;
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(positions.map((_, i) => (i % 3 === 1 ? 1 : 0))),
        uvs: new Float32Array(count * 2),
        indices: new Uint32Array(indices),
    });

    /** Adds a piece between two sides, each by where it is on the north edge and on the south one. */
    function addStrip(north: number, south: number, west: Extent, east: Extent): void {
        const first = positions.length / 3;
        positions.push(west[0], 0, north, west[1], 0, south, east[1], 0, south, east[0], 0, north);
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the lawn reaches from the middle of the museum. */
const LAWN_REACH = 120;
/** The share of a strip that it's measured in from its edge, to be clear of the corners on it. */
const SLIVER = 1e-4;

/** Each hole, by its corners in order round its edge. */
const HOLES: readonly (readonly FloorPoint[])[] = [
    // Its edge is inside the Night Room's wall
    listOutline(createDisc({ ...NIGHT_ROOM_MIDDLE, radius: NIGHT_PIT_RADIUS - 0.1 })),
    listOutline({
        minX: GLASS_FLOOR.x - GLASS_HOLE_HALF_WIDTH, maxX: GLASS_FLOOR.x + GLASS_HOLE_HALF_WIDTH,
        minZ: GLASS_FLOOR.z - GLASS_HOLE_HALF_WIDTH, maxZ: GLASS_FLOOR.z + GLASS_HOLE_HALF_WIDTH,
    }),
    // The atrium's floor and its wall cover the edge of this one
    listOutline({ minX: STAIR_HOLE.along[0], maxX: STAIR_HOLE.along[1] + 0.1, minZ: STAIR_HOLE.across[0] - 0.1, maxZ: STAIR_HOLE.across[1] + 0.1, frame: NORTH_END }),
    listOutline({ minX: STAIRWELL.x[0], maxX: STAIRWELL.x[1], minZ: STAIRWELL.z[0], maxZ: STAIRWELL.z[1] }),
];

function createDisc({ x, z, radius }: FloorPoint & { readonly radius: number }): FramedArea {
    return { frame: { x, z, turn: 0, radius }, minX: 0, maxX: 2 * Math.PI * radius, minZ: 0, maxZ: 0 };
}

/** Returns where a hole starts and ends along a line from west to east, or undefined if the line misses it. */
function measureAcross(hole: readonly FloorPoint[], z: number): Extent | undefined {
    let west = Infinity;
    let east = -Infinity;
    hole.forEach((from, i) => {
        const to = hole[(i + 1) % hole.length];
        if ((from.z > z) === (to.z > z)) return;
        const x = from.x + ((z - from.z) / (to.z - from.z)) * (to.x - from.x);
        west = Math.min(west, x);
        east = Math.max(east, x);
    });
    return west < east ? [west, east] : undefined;
}
