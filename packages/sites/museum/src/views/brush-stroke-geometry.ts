import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates one long brush stroke, standing on the origin, as if someone had
 * painted it on the air. It climbs as it goes round. Each hair of the brush
 * leaves a streak of its own, and runs out of paint in its own place, so the
 * end of the stroke is ragged. It has a front and a back in one place, so
 * that it shows from both sides.
 */
export function createBrushStrokeGeometry(): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    let lowest = Infinity;
    for (let i = 0; i <= ALONG; i++) {
        for (let j = 0; j <= ACROSS; j++) {
            const along = i / ALONG;
            const across = j / ACROSS;
            const point = placeOnStroke(along, across);
            const [ax, ay, az] = subtract(placeOnStroke(along + 1e-3, across), point);
            const [bx, by, bz] = subtract(placeOnStroke(along, across + 1e-3), point);
            const normal = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
            const size = Math.hypot(normal[0], normal[1], normal[2]) || 1;
            positions.push(...point);
            normals.push(normal[0] / size, normal[1] / size, normal[2] / size);
            colors.push(...findColour(along, across), 1);
            // The back's own corner, in the same place, facing the other way
            positions.push(...point);
            normals.push(-normal[0] / size, -normal[1] / size, -normal[2] / size);
            colors.push(...findColour(along, across), 1);
            lowest = Math.min(lowest, point[1]);
        }
    }
    for (let at = 1; at < positions.length; at += 3) positions[at] -= lowest;
    for (let j = 0; j < ACROSS; j++) {
        // Where this hair touches down, and where it runs dry
        const start = Math.round(ALONG * 0.03 * findHair(j / ACROSS + 5));
        const end = Math.round(ALONG * (0.70 + 0.30 * findHair(j / ACROSS)));
        for (let i = start; i < end; i++) {
            const a = 2 * (i * (ACROSS + 1) + j);
            const b = a + 2 * (ACROSS + 1);
            indices.push(a, b, a + 2, b, b + 2, a + 2);
            indices.push(a + 1, a + 3, b + 1, b + 1, a + 3, b + 3);
        }
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array((positions.length / 3) * 2),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
    });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Triple = [number, number, number];

const ALONG = 220;
const ACROSS = 56;
const TURNS = 1.45;
const RADIUS = 0.36;
const CLIMB = 0.72;
const WIDTH = 0.36;

/** Returns a number from 0 to 1 that belongs to a hair of the brush, by how far across the brush it is. Neighbours are alike, and clump together. */
function findHair(across: number): number {
    return 0.5 + 0.28 * Math.sin(across * 23) + 0.22 * Math.sin(across * 61 + 2);
}

function placeOnStroke(along: number, across: number): Triple {
    const turn = along * TURNS * 2 * Math.PI;
    // The brush presses down as it starts, and lifts off as it ends
    const width = WIDTH * (0.72 + 0.28 * Math.sin(Math.min(1, along * 3) * 0.5 * Math.PI)) * (1 - 0.25 * along);
    // It leans back, more so as it climbs, and the streaks make it wavy
    const lean = 0.18 + 0.5 * along;
    const from = (across - 0.5) * width;
    const out = RADIUS * (1 - 0.22 * along) + from * Math.sin(lean) + 0.006 * findHair(across);
    return [out * Math.cos(turn), CLIMB * along ** 1.1 + from * Math.cos(lean), out * Math.sin(turn)];
}

/** Vermilion, with some orange still on the brush. The colours are linear, not sRGB. */
function findColour(along: number, across: number): Triple {
    const hair = findHair(across);
    const orange = Math.max(0, Math.min(1, 1.6 * findHair(across * 0.7 + 3) - 0.6)) * (1 - 0.6 * along);
    const shade = 0.62 + 0.5 * hair;
    return [(0.62 + 0.14 * orange) * shade, (0.045 + 0.24 * orange) * shade, (0.018 + 0.01 * orange) * shade];
}

function subtract(a: Triple, b: Triple): Triple {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
