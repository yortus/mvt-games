import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a strange attractor as a tube, standing at the origin. It's the
 * path of a point that follows Edward Lorenz's equations for moving air. The
 * point circles one wing and then the other for ever, and never comes back
 * to quite the same place.
 */
export function createAttractorGeometry(): Geometry3D {
    const path = tracePath();
    const positions = new Float32Array(POINT_COUNT * SIDES * 3);
    const normals = new Float32Array(positions.length);
    const indices = new Uint32Array((POINT_COUNT - 1) * SIDES * 6);
    // A direction square to the path, carried along it, so that the tube never twists
    let sideX = 1;
    let sideY = 0;
    let sideZ = 0;
    for (let i = 0; i < POINT_COUNT; i++) {
        const before = Math.max(0, i - 1) * 3;
        const after = Math.min(POINT_COUNT - 1, i + 1) * 3;
        let alongX = path[after] - path[before];
        let alongY = path[after + 1] - path[before + 1];
        let alongZ = path[after + 2] - path[before + 2];
        const length = Math.hypot(alongX, alongY, alongZ);
        alongX /= length;
        alongY /= length;
        alongZ /= length;
        const lean = sideX * alongX + sideY * alongY + sideZ * alongZ;
        sideX -= lean * alongX;
        sideY -= lean * alongY;
        sideZ -= lean * alongZ;
        const size = Math.hypot(sideX, sideY, sideZ);
        sideX /= size;
        sideY /= size;
        sideZ /= size;
        const upX = alongY * sideZ - alongZ * sideY;
        const upY = alongZ * sideX - alongX * sideZ;
        const upZ = alongX * sideY - alongY * sideX;
        for (let j = 0; j < SIDES; j++) {
            const cos = Math.cos((j / SIDES) * 2 * Math.PI);
            const sin = Math.sin((j / SIDES) * 2 * Math.PI);
            const at = (i * SIDES + j) * 3;
            normals[at] = sideX * cos + upX * sin;
            normals[at + 1] = sideY * cos + upY * sin;
            normals[at + 2] = sideZ * cos + upZ * sin;
            positions[at] = path[i * 3] + normals[at] * TUBE_RADIUS;
            positions[at + 1] = path[i * 3 + 1] + normals[at + 1] * TUBE_RADIUS;
            positions[at + 2] = path[i * 3 + 2] + normals[at + 2] * TUBE_RADIUS;
        }
    }
    let index = 0;
    for (let i = 0; i < POINT_COUNT - 1; i++) {
        for (let j = 0; j < SIDES; j++) {
            const a = i * SIDES + j;
            const b = i * SIDES + ((j + 1) % SIDES);
            // Anticlockwise, seen from outside the tube
            for (const corner of [a, b, a + SIDES, b, b + SIDES, a + SIDES]) indices[index++] = corner;
        }
    }
    // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
    const uvs = new Float32Array((positions.length / 3) * 2);
    return new Geometry3D({ positions, normals, uvs, indices });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const POINT_COUNT = 2400;
const SIDES = 7;
const TUBE_RADIUS = 0.0085;
const HEIGHT = 1.15;

/** Follows the point, and returns its path, standing on the origin, as x, y and z one after another. */
function tracePath(): Float32Array {
    const path = new Float32Array(POINT_COUNT * 3);
    let x = 1;
    let y = 1;
    let z = 20;
    const step = 0.0025;
    const stepsPerPoint = 5;
    // It settles on to the attractor before the path begins
    for (let i = -400; i < POINT_COUNT; i++) {
        for (let j = 0; j < stepsPerPoint; j++) {
            const dx = 10 * (y - x);
            const dy = x * (28 - z) - y;
            const dz = x * y - (8 / 3) * z;
            x += dx * step;
            y += dy * step;
            z += dz * step;
        }
        if (i >= 0) path.set([x, z, y], i * 3);
    }
    let lowest = Infinity;
    let highest = -Infinity;
    for (let at = 1; at < path.length; at += 3) {
        lowest = Math.min(lowest, path[at]);
        highest = Math.max(highest, path[at]);
    }
    const scale = HEIGHT / (highest - lowest);
    for (let at = 0; at < path.length; at += 3) {
        path[at] *= scale;
        path[at + 1] = (path[at + 1] - lowest) * scale + TUBE_RADIUS;
        path[at + 2] *= scale;
    }
    return path;
}
