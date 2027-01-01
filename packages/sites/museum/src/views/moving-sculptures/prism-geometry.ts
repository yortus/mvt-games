import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a flat plate with straight sides, from the corners of its face, which go anticlockwise. Its back is at a z of 0, and its face at `depth`. */
export function createPrismGeometry(corners: readonly (readonly [x: number, y: number])[], depth: number): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    for (const side of [1, -1]) {
        const first = positions.length / 3;
        for (const [x, y] of corners) {
            positions.push(x, y, side > 0 ? depth : 0);
            normals.push(0, 0, side);
        }
        for (let i = 1; i < corners.length - 1; i++) {
            if (side > 0) indices.push(first, first + i, first + i + 1);
            else indices.push(first, first + i + 1, first + i);
        }
    }
    corners.forEach(([fromX, fromY], i) => {
        const [toX, toY] = corners[(i + 1) % corners.length];
        const length = Math.hypot(toX - fromX, toY - fromY);
        const first = positions.length / 3;
        positions.push(fromX, fromY, 0, toX, toY, 0, toX, toY, depth, fromX, fromY, depth);
        for (let corner = 0; corner < 4; corner++) normals.push((toY - fromY) / length, (fromX - toX) / length, 0);
        indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    });
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array((positions.length / 3) * 2),
        indices: new Uint32Array(indices),
    });
}
