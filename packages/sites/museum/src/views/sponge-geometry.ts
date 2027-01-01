import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a Menger sponge, standing on the origin. Cut a cube into 27, take
 * out the one in the middle and the six in the middles of its sides, and do
 * the same to each cube that's left. This one has been cut three times. Only
 * the faces that can be seen are made, darker the deeper in they are.
 */
export function createSpongeGeometry(): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const cell = [0, 0, 0];
    const beyond = [0, 0, 0];
    for (cell[0] = 0; cell[0] < CELLS; cell[0]++) {
        for (cell[1] = 0; cell[1] < CELLS; cell[1]++) {
            for (cell[2] = 0; cell[2] < CELLS; cell[2]++) {
                if (isSolid(cell)) addFaces();
            }
        }
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
        uvs: new Float32Array((positions.length / 3) * 2),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    function addFaces(): void {
        for (let axis = 0; axis < 3; axis++) {
            for (const side of [-1, 1]) {
                for (let i = 0; i < 3; i++) beyond[i] = cell[i] + (i === axis ? side : 0);
                if (isSolid(beyond)) continue;
                addFace(axis, side);
            }
        }
    }

    function addFace(axis: number, side: number): void {
        const u = (axis + 1) % 3;
        const v = (axis + 2) % 3;
        const first = positions.length / 3;
        // How far in the space in front of the face is from the outside of the cube
        const depth = Math.max(0, Math.min(...beyond.map((at) => Math.min(at, CELLS - 1 - at))) + 1);
        const shade = Math.max(0.22, 1 - depth * 0.11);
        for (const [atU, atV] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const corner = [0, 0, 0];
            corner[axis] = cell[axis] + (side > 0 ? 1 : 0);
            corner[u] = cell[u] + atU;
            corner[v] = cell[v] + atV;
            positions.push((corner[0] / CELLS - 0.5) * SIZE, (corner[1] / CELLS) * SIZE, (corner[2] / CELLS - 0.5) * SIZE);
            for (let i = 0; i < 3; i++) normals.push(i === axis ? side : 0);
            colors.push(shade, shade, shade, 1);
        }
        // Anticlockwise, seen from outside
        if (side > 0) indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        else indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const CUTS = 3;
const CELLS = 3 ** CUTS;
/** How long its sides are, in metres. */
const SIZE = 0.74;

/** Whether the smallest cube at (x, y, z) is still there. At every size, a cube goes if it's in the middle of its block along two axes or more. */
function isSolid([x, y, z]: readonly number[]): boolean {
    if (Math.min(x, y, z) < 0 || Math.max(x, y, z) >= CELLS) return false;
    for (let size = 1; size < CELLS; size *= 3) {
        const isMiddle = (at: number): number => (Math.floor(at / size) % 3 === 1 ? 1 : 0);
        if (isMiddle(x) + isMiddle(y) + isMiddle(z) >= 2) return false;
    }
    return true;
}
