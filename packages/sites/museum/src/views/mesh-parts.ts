import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export type Point = readonly [x: number, y: number, z: number];
export type MeshColour = readonly [red: number, green: number, blue: number];

/** Builds one geometry out of coloured parts. */
export interface MeshParts {
    /** Adds a straight tube, open at both ends, which should be inside something else. It can't be upright. */
    readonly addTube: (from: Point, to: Point, radius: number, colour: MeshColour) => void;
    /** Adds a box, by its middle and its size. */
    readonly addBox: (middle: Point, size: Point, colour: MeshColour) => void;
    /** Creates the geometry from everything added so far. */
    readonly createGeometry: () => Geometry3D;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMeshParts(): MeshParts {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    return {
        addTube([fromX, fromY, fromZ], [toX, toY, toZ], radius, colour) {
            const length = Math.hypot(toX - fromX, toY - fromY, toZ - fromZ);
            const along: Point = [(toX - fromX) / length, (toY - fromY) / length, (toZ - fromZ) / length];
            // Two directions square to the tube, one of them level
            const levelSize = Math.hypot(along[0], along[2]);
            const level: Point = [along[2] / levelSize, 0, -along[0] / levelSize];
            const other: Point = [along[1] * level[2], along[2] * level[0] - along[0] * level[2], -along[1] * level[0]];
            const first = positions.length / 3;
            for (let j = 0; j < TUBE_SIDES; j++) {
                const cos = Math.cos((j / TUBE_SIDES) * 2 * Math.PI);
                const sin = Math.sin((j / TUBE_SIDES) * 2 * Math.PI);
                const normal: Point = [level[0] * cos + other[0] * sin, level[1] * cos + other[1] * sin, level[2] * cos + other[2] * sin];
                for (const [x, y, z] of [[fromX, fromY, fromZ], [toX, toY, toZ]]) {
                    addCorner([x + normal[0] * radius, y + normal[1] * radius, z + normal[2] * radius], normal, colour);
                }
            }
            for (let j = 0; j < TUBE_SIDES; j++) {
                const a = first + j * 2;
                const b = first + ((j + 1) % TUBE_SIDES) * 2;
                indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
        },

        addBox(middle, size, colour) {
            for (let axis = 0; axis < 3; axis++) {
                for (const side of [-1, 1]) addFace(middle, size, colour, axis, side);
            }
        },

        createGeometry: () => new Geometry3D({
            positions: new Float32Array(positions),
            normals: new Float32Array(normals),
            // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
            uvs: new Float32Array((positions.length / 3) * 2),
            colors: new Float32Array(colors),
            indices: new Uint32Array(indices),
        }),
    };

    function addFace(middle: Point, size: Point, colour: MeshColour, axis: number, side: number): void {
        const u = (axis + 1) % 3;
        const v = (axis + 2) % 3;
        const first = positions.length / 3;
        for (const [atU, atV] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
            const corner = [middle[0], middle[1], middle[2]];
            corner[axis] += side * 0.5 * size[axis];
            corner[u] += atU * size[u];
            corner[v] += atV * size[v];
            addCorner([corner[0], corner[1], corner[2]], [axis === 0 ? side : 0, axis === 1 ? side : 0, axis === 2 ? side : 0], colour);
        }
        // Anticlockwise, seen from outside
        if (side > 0) indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
        else indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
    }

    function addCorner(position: Point, normal: Point, colour: MeshColour): void {
        positions.push(...position);
        normals.push(...normal);
        colors.push(...colour, 1);
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TUBE_SIDES = 8;
