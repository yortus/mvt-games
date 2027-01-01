import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a Klein bottle, standing on its base at the origin. */
export function createKleinBottleGeometry(): Geometry3D {
    const positions = new Float32Array((ALONG + 1) * (ROUND + 1) * 3);
    const normals = new Float32Array(positions.length);
    const indices = new Uint32Array(ALONG * ROUND * 6);
    const point = [0, 0, 0];
    const alongPoint = [0, 0, 0];
    const roundPoint = [0, 0, 0];
    let lowest = Infinity;
    let highest = -Infinity;
    for (let i = 0; i <= ALONG; i++) {
        for (let j = 0; j <= ROUND; j++) {
            const u = (i / ALONG) * Math.PI;
            const v = (j / ROUND) * 2 * Math.PI;
            const at = (i * (ROUND + 1) + j) * 3;
            placeOnBottle(u, v, point);
            placeOnBottle(u + 1e-3, v, alongPoint);
            placeOnBottle(u, v + 1e-3, roundPoint);
            positions.set(point, at);
            lowest = Math.min(lowest, point[1]);
            highest = Math.max(highest, point[1]);
            // The normal is square to both directions along the surface
            const ax = alongPoint[0] - point[0];
            const ay = alongPoint[1] - point[1];
            const az = alongPoint[2] - point[2];
            const bx = roundPoint[0] - point[0];
            const by = roundPoint[1] - point[1];
            const bz = roundPoint[2] - point[2];
            const nx = ay * bz - az * by;
            const ny = az * bx - ax * bz;
            const nz = ax * by - ay * bx;
            const size = Math.hypot(nx, ny, nz) || 1;
            normals.set([nx / size, ny / size, nz / size], at);
        }
    }
    const scale = BOTTLE_HEIGHT / (highest - lowest);
    for (let at = 0; at < positions.length; at += 3) {
        positions[at] *= scale;
        positions[at + 1] = (positions[at + 1] - lowest) * scale;
        positions[at + 2] *= scale;
    }
    let index = 0;
    for (let i = 0; i < ALONG; i++) {
        for (let j = 0; j < ROUND; j++) {
            const a = i * (ROUND + 1) + j;
            const b = a + ROUND + 1;
            for (const corner of [a, b, a + 1, b, b + 1, a + 1]) indices[index++] = corner;
        }
    }
    return new Geometry3D({ positions, normals, indices });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How finely the bottle is drawn, along it and round it, and how tall it stands, in metres. */
const ALONG = 120;
const ROUND = 36;
const BOTTLE_HEIGHT = 1.5;

/** Writes the point at `u` along the bottle and `v` round it, by the usual equations of the bottle's familiar shape. */
function placeOnBottle(u: number, v: number, out: number[]): void {
    const cosU = Math.cos(u);
    const sinU = Math.sin(u);
    const cosV = Math.cos(v);
    out[0] = (-2 / 15) * cosU * (3 * cosV - 30 * sinU + 90 * cosU ** 4 * sinU - 60 * cosU ** 6 * sinU + 5 * cosU * cosV * sinU);
    out[1] = (-1 / 15) * sinU * (
        3 * cosV - 3 * cosU ** 2 * cosV - 48 * cosU ** 4 * cosV + 48 * cosU ** 6 * cosV - 60 * sinU + 5 * cosU * cosV * sinU
        - 5 * cosU ** 3 * cosV * sinU - 80 * cosU ** 5 * cosV * sinU + 80 * cosU ** 7 * cosV * sinU
    );
    out[2] = (2 / 15) * (3 + 5 * cosU * sinU) * Math.sin(v);
}
