import { Geometry3D } from '@pixi/3d';
import { createRandom, type Random } from '@mvtjs/game-kit/random';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a torus knot, standing on the origin, covered in thick brush
 * strokes. The knot is a rope that goes twice round a ring one way and three
 * times the other, before its ends meet. The strokes stand out from it a
 * little, as thick paint does.
 */
export function createPaintedKnotGeometry(): Geometry3D {
    const strokes = createStrokes(createRandom({ seed: 7 }));
    const positions = new Float32Array((ALONG + 1) * (ROUND + 1) * 3);
    const normals = new Float32Array(positions.length);
    const colors = new Float32Array((positions.length / 3) * 4);
    const indices = new Uint32Array(ALONG * ROUND * 6);
    let lowest = Infinity;
    for (let i = 0; i <= ALONG; i++) {
        // The last ring is the first one again
        const along = (i % ALONG) / ALONG;
        for (let j = 0; j <= ROUND; j++) {
            const round = (j % ROUND) / ROUND;
            const at = i * (ROUND + 1) + j;
            const { colour, height } = findPaint(strokes, along, round);
            const point = placeOnKnot(along, round, TUBE_RADIUS + height);
            positions.set(point, at * 3);
            colors.set([...colour, 1], at * 4);
            lowest = Math.min(lowest, point[1]);
        }
    }
    for (let at = 1; at < positions.length; at += 3) positions[at] -= lowest;
    for (let i = 0; i <= ALONG; i++) {
        for (let j = 0; j <= ROUND; j++) normals.set(findNormal(positions, i, j), (i * (ROUND + 1) + j) * 3);
    }
    let index = 0;
    for (let i = 0; i < ALONG; i++) {
        for (let j = 0; j < ROUND; j++) {
            const a = i * (ROUND + 1) + j;
            const b = a + ROUND + 1;
            for (const corner of [a, a + 1, b, b, a + 1, b + 1]) indices[index++] = corner;
        }
    }
    // A plain colour has no use for texture coordinates. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
    return new Geometry3D({ positions, normals, uvs: new Float32Array((positions.length / 3) * 2), colors, indices });
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** A stroke on the rope. Its place and its size are shares of the way along the rope, and round it. */
interface Stroke {
    readonly along: number;
    readonly round: number;
    readonly length: number;
    readonly width: number;
    /** How far round the rope it goes, for its own length along it. */
    readonly slant: number;
    readonly colour: Triple;
    readonly seed: number;
}

type Triple = readonly [number, number, number];

/** How finely it's drawn, along the rope and round it. */
const ALONG = 620;
const ROUND = 48;
const STROKE_COUNT = 230;
/** The size of the ring, and of the rope, in metres. */
const RING = 0.35;
const TUBE_RADIUS = 0.088;
const PAINT_HEIGHT = 0.011;
/** Vermilion, cobalt, cadmium yellow, cream, viridian and rose. The colours are linear, not sRGB. */
const COLOURS: readonly Triple[] = [[0.66, 0.06, 0.02], [0.02, 0.10, 0.42], [0.80, 0.42, 0.02], [0.80, 0.70, 0.50], [0.02, 0.24, 0.17], [0.62, 0.13, 0.20]];

function createStrokes(random: Random): Stroke[] {
    return Array.from({ length: STROKE_COUNT }, () => ({
        along: random.next(),
        round: random.next(),
        length: random.between(0.018, 0.045),
        width: random.between(0.09, 0.19),
        slant: random.between(-0.35, 0.35),
        colour: COLOURS[random.nextIndex(COLOURS.length)],
        seed: random.between(0, 100),
    }));
}

/** Returns the colour and the height of the paint at a place on the rope, from the last stroke that covers it. */
function findPaint(strokes: readonly Stroke[], along: number, round: number): { colour: Triple; height: number } {
    for (let i = strokes.length - 1; i >= 0; i--) {
        const stroke = strokes[i];
        const goneAlong = wrap(along - stroke.along) / stroke.length;
        if (Math.abs(goneAlong) > 1) continue;
        const { width, slant, colour, seed } = stroke;
        const goneRound = wrap(round - stroke.round - slant * goneAlong * width) / width;
        if (Math.abs(goneRound) > 1) continue;
        // Each hair of the brush leaves a groove, and lifts off in its own place
        const hair = 0.5 + 0.5 * Math.sin(goneRound * 11 + seed) * Math.cos(goneRound * 4.3 + seed * 3);
        if (Math.abs(goneAlong) > 0.78 + 0.22 * hair) continue;
        const edge = Math.min(1, (1 - Math.abs(goneRound)) * 4);
        const shade = 0.72 + 0.45 * hair;
        return { colour: [colour[0] * shade, colour[1] * shade, colour[2] * shade], height: PAINT_HEIGHT * edge * (0.45 + 0.55 * hair) };
    }
    return { colour: [0.60, 0.50, 0.36], height: 0 };
}

/** Returns the shorter way round to a share of something that joins up, from -0.5 to 0.5. */
function wrap(share: number): number {
    return share - Math.round(share);
}

function placeOnKnot(along: number, round: number, radius: number): [number, number, number] {
    const middle = findRope(along);
    const next = findRope(along + 1e-4);
    const forward = scale(subtract(next, middle));
    // Out from the ring that the rope winds round, made square to the rope
    const turn = along * 2 * Math.PI;
    const out: Triple = [Math.cos(3 * turn) * Math.cos(2 * turn), Math.cos(3 * turn) * Math.sin(2 * turn), Math.sin(3 * turn)];
    const lean = out[0] * forward[0] + out[1] * forward[1] + out[2] * forward[2];
    const up = scale([out[0] - lean * forward[0], out[1] - lean * forward[1], out[2] - lean * forward[2]]);
    const side = cross(forward, up);
    const cos = Math.cos(round * 2 * Math.PI) * radius;
    const sin = Math.sin(round * 2 * Math.PI) * radius;
    return [middle[0] + up[0] * cos + side[0] * sin, middle[1] + up[1] * cos + side[1] * sin, middle[2] + up[2] * cos + side[2] * sin];
}

function findRope(along: number): Triple {
    const turn = along * 2 * Math.PI;
    const out = RING * (1 + 0.42 * Math.cos(3 * turn));
    return [out * Math.cos(2 * turn), out * Math.sin(2 * turn), 0.42 * RING * Math.sin(3 * turn)];
}

/** Returns the direction that's square to the surface at a corner of the grid, from the corners on each side of it. */
function findNormal(positions: Float32Array, i: number, j: number): Triple {
    const pick = (row: number, column: number): Triple => {
        const at = (((row + ALONG) % ALONG) * (ROUND + 1) + ((column + ROUND) % ROUND)) * 3;
        return [positions[at], positions[at + 1], positions[at + 2]];
    };
    return scale(cross(subtract(pick(i, j + 1), pick(i, j - 1)), subtract(pick(i + 1, j), pick(i - 1, j))));
}

function subtract(a: Triple, b: Triple): Triple {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Triple, b: Triple): Triple {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** Returns the same direction, 1 long. */
function scale(a: Triple): Triple {
    const size = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / size, a[1] / size, a[2] / size];
}
