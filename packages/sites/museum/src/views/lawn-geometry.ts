import { Geometry3D } from '@pixi/3d';
import { type Extent, NIGHT_PIT_RADIUS, NIGHT_ROOM_MIDDLE, STAIRWELL } from '../data';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the lawn, which lies flat round the middle of the museum. It has
 * two holes in it: a round one, since the Night Room's floor needs what's
 * below it to be clear, and one for the stairs down to the lower floor.
 */
export function createLawnGeometry(): Geometry3D {
    const positions: number[] = [];
    const indices: number[] = [];
    const west = NIGHT_ROOM_MIDDLE.x - SQUARE_HALF_WIDTH;
    const east = NIGHT_ROOM_MIDDLE.x + SQUARE_HALF_WIDTH;
    const north = NIGHT_ROOM_MIDDLE.z - SQUARE_HALF_WIDTH;
    const south = NIGHT_ROOM_MIDDLE.z + SQUARE_HALF_WIDTH;
    // In strips from north to south, each cut in two by a hole, or in one piece
    addRectangle([-LAWN_REACH, LAWN_REACH], [-LAWN_REACH, north]);
    addRectangle([-LAWN_REACH, west], [north, south]);
    addRectangle([east, LAWN_REACH], [north, south]);
    addRectangle([-LAWN_REACH, LAWN_REACH], [south, STAIRWELL.z[0]]);
    addRectangle([-LAWN_REACH, STAIRWELL.x[0]], STAIRWELL.z);
    addRectangle([STAIRWELL.x[1], LAWN_REACH], STAIRWELL.z);
    addRectangle([-LAWN_REACH, LAWN_REACH], [STAIRWELL.z[1], LAWN_REACH]);
    addSquareWithRoundHole();
    const count = positions.length / 3;
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(positions.map((_, i) => (i % 3 === 1 ? 1 : 0))),
        uvs: new Float32Array(count * 2),
        indices: new Uint32Array(indices),
    });

    function addRectangle([minX, maxX]: Extent, [minZ, maxZ]: Extent): void {
        const first = positions.length / 3;
        positions.push(minX, 0, minZ, minX, 0, maxZ, maxX, 0, maxZ, maxX, 0, minZ);
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }

    /** Fills in from a square to the circle inside it. */
    function addSquareWithRoundHole(): void {
        const first = positions.length / 3;
        for (let i = 0; i <= HOLE_PIECES; i++) {
            const angle = (i / HOLE_PIECES) * 2 * Math.PI;
            const cos = Math.cos(angle);
            const sin = Math.sin(angle);
            const toSquare = SQUARE_HALF_WIDTH / Math.max(Math.abs(cos), Math.abs(sin));
            for (const radius of [HOLE_RADIUS, toSquare]) positions.push(NIGHT_ROOM_MIDDLE.x + cos * radius, 0, NIGHT_ROOM_MIDDLE.z + sin * radius);
        }
        for (let i = 0; i < HOLE_PIECES; i++) {
            const at = first + i * 2;
            indices.push(at, at + 3, at + 1, at, at + 2, at + 3);
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far the lawn reaches from the middle of the museum. */
const LAWN_REACH = 120;
/** The hole's edge is inside the Night Room's wall. */
const HOLE_RADIUS = NIGHT_PIT_RADIUS - 0.1;
const SQUARE_HALF_WIDTH = NIGHT_PIT_RADIUS + 0.3;
/** A multiple of 8, so the square's corners are among them. */
const HOLE_PIECES = 64;
