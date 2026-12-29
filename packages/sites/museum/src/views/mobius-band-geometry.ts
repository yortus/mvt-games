import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a Möbius band, standing on the origin. It's a flat strip whose ends
 * were joined after half a turn. So it has only one side, and only one edge:
 * a finger that follows either one comes back to where it began, having been
 * everywhere. The strip is blue, and its edge is brass.
 */
export function createMobiusBandGeometry(): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    // The strip's cut end is a thin rectangle, and each side of that sweeps round the band
    const halfWidth = WIDTH / 2;
    const halfThickness = THICKNESS / 2;
    addSide([-halfWidth, halfThickness], [halfWidth, halfThickness], STRIP_COLOUR);
    addSide([halfWidth, halfThickness], [halfWidth, -halfThickness], EDGE_COLOUR);
    addSide([halfWidth, -halfThickness], [-halfWidth, -halfThickness], STRIP_COLOUR);
    addSide([-halfWidth, -halfThickness], [-halfWidth, halfThickness], EDGE_COLOUR);

    let lowest = Infinity;
    for (let at = 1; at < positions.length; at += 3) lowest = Math.min(lowest, positions[at]);
    for (let at = 1; at < positions.length; at += 3) positions[at] -= lowest;
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
        uvs: new Float32Array((positions.length / 3) * 2),
        colors: new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    /** Adds what one side of the cut end sweeps out, from one of its corners to the other. A corner is how far it is across the strip, and through it. */
    function addSide(from: Corner, to: Corner, colour: readonly [number, number, number]): void {
        const first = positions.length / 3;
        for (let i = 0; i <= ROUND; i++) {
            const angle = (i / ROUND) * 2 * Math.PI;
            for (let j = 0; j <= ACROSS; j++) {
                const part = j / ACROSS;
                const corner: Corner = [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part];
                const place = placeOnBand(angle, corner);
                positions.push(...place);
                // Square to the way round the band, and to the way across this side
                normals.push(...findNormal(subtract(placeOnBand(angle + 1e-3, corner), place), subtract(placeOnBand(angle, to), placeOnBand(angle, from))));
                colors.push(...colour, 1);
            }
        }
        for (let i = 0; i < ROUND; i++) {
            for (let j = 0; j < ACROSS; j++) {
                const a = first + i * (ACROSS + 1) + j;
                const b = a + ACROSS + 1;
                indices.push(a, b, a + 1, b, b + 1, a + 1);
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Corner = readonly [across: number, through: number];
type Point = readonly [x: number, y: number, z: number];

const ROUND = 160;
const ACROSS = 6;
/** The size of the ring, from its middle to the middle of the strip, and the strip's width and thickness, in metres. */
const RADIUS = 0.42;
const WIDTH = 0.34;
const THICKNESS = 0.022;
const STRIP_COLOUR = [0.02, 0.08, 0.28] as const;
const EDGE_COLOUR = [0.72, 0.42, 0.13] as const;

/** Returns the place of a corner of the strip's cut end, once it has been carried round the ring by `angle` and turned by half as much. */
function placeOnBand(angle: number, [across, through]: Corner): Point {
    const lean = angle / 2 + 0.6;
    const outward = RADIUS + across * Math.sin(lean) + through * Math.cos(lean);
    return [outward * Math.cos(angle), outward * Math.sin(angle), across * Math.cos(lean) - through * Math.sin(lean)];
}

function subtract(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function findNormal([ax, ay, az]: Point, [bx, by, bz]: Point): Point {
    const x = ay * bz - az * by;
    const y = az * bx - ax * bz;
    const z = ax * by - ay * bx;
    const size = Math.hypot(x, y, z);
    return [x / size, y / size, z / size];
}
