import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * A surface that changes shape every frame. Its corners are in a grid, by
 * column and row. Write where they all are to `positions`, and then call
 * `finish`, which works out the way that each one faces and sends them all
 * to the GPU.
 */
export interface MovingGrid {
    readonly geometry: Geometry3D;
    /** Every corner's x, y and z, one row after another. */
    readonly positions: Float32Array;
    readonly finish: () => void;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface MovingGridOptions {
    /** How many corners it has in each row, and how many rows. */
    readonly columns: number;
    readonly rows: number;
    /** How many separate grids there are, one after another in `positions`. Defaults to 1. */
    readonly copies?: number;
    /** Whether each row is a closed loop, whose last corner is in the same place as its first. Defaults to false. */
    readonly isLoop?: boolean;
    /** Returns a corner's colour, as linear light, from how far across the grid and how far up it is, from 0 to 1. */
    readonly findColour: (across: number, up: number, copy: number) => readonly [red: number, green: number, blue: number];
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMovingGrid({ columns, rows, copies = 1, isLoop = false, findColour }: MovingGridOptions): MovingGrid {
    const count = columns * rows * copies;
    const colors = new Float32Array(count * 4);
    const indices: number[] = [];
    for (let copy = 0; copy < copies; copy++) {
        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const at = (copy * rows + row) * columns + column;
                colors.set([...findColour(column / (columns - 1), row / (rows - 1), copy), 1], at * 4);
                if (row < rows - 1 && column < columns - 1) indices.push(at, at + 1, at + columns + 1, at, at + columns + 1, at + columns);
            }
        }
    }
    const geometry = new Geometry3D({
        positions: new Float32Array(count * 3),
        normals: new Float32Array(count * 3),
        // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
        uvs: new Float32Array(count * 2),
        colors,
        indices: new Uint32Array(indices),
        dynamic: true,
        quantizeNormals: false,
    });
    const positions = geometry.positions as Float32Array;
    const normals = geometry.normals as Float32Array;
    return {
        geometry,
        positions,
        finish() {
            for (let copy = 0; copy < copies; copy++) measureNormals(copy * rows * columns);
            geometry.attributes.aPosition.buffer.update();
            geometry.attributes.aNormal.buffer.update();
        },
    };

    /** Works out the way that each corner of one grid faces, from the corners on each side of it. */
    function measureNormals(first: number): void {
        for (let row = 0; row < rows; row++) {
            const below = first + Math.max(0, row - 1) * columns;
            const above = first + Math.min(rows - 1, row + 1) * columns;
            for (let column = 0; column < columns; column++) {
                const left = first + row * columns + (column > 0 ? column - 1 : isLoop ? columns - 2 : 0);
                const right = first + row * columns + (column < columns - 1 ? column + 1 : isLoop ? 1 : columns - 1);
                const acrossX = positions[right * 3] - positions[left * 3];
                const acrossY = positions[right * 3 + 1] - positions[left * 3 + 1];
                const acrossZ = positions[right * 3 + 2] - positions[left * 3 + 2];
                const upX = positions[(above + column) * 3] - positions[(below + column) * 3];
                const upY = positions[(above + column) * 3 + 1] - positions[(below + column) * 3 + 1];
                const upZ = positions[(above + column) * 3 + 2] - positions[(below + column) * 3 + 2];
                let x = acrossY * upZ - acrossZ * upY;
                let y = acrossZ * upX - acrossX * upZ;
                let z = acrossX * upY - acrossY * upX;
                const at = (first + row * columns + column) * 3;
                let size = Math.hypot(x, y, z);
                // Where a whole row is one point, such as the top of a ball, it faces away from the middle
                if (size < 1e-9) {
                    x = positions[at];
                    y = positions[at + 1];
                    z = positions[at + 2];
                    size = Math.hypot(x, y, z) || 1;
                }
                normals[at] = x / size;
                normals[at + 1] = y / size;
                normals[at + 2] = z / size;
            }
        }
    }
}
