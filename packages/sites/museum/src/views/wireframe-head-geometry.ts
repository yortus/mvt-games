import { Geometry3D } from '@pixi/3d';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A head that a computer of long ago might have drawn: its lines, and the dark surface just under them, which hides the lines at the back. */
export interface WireframeHead {
    readonly lines: Geometry3D;
    readonly surface: Geometry3D;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates a head, a little less than a metre tall, that stands on the origin
 * and faces +z. It's level rings from the neck to the crown. A short table
 * says how wide and how deep the head is at each height. The face is a sum
 * of smooth bumps and hollows on the front of that.
 */
export function createWireframeHead(): WireframeHead {
    const points: Point[] = [];
    const normals: Point[] = [];
    for (let ring = 0; ring <= RINGS; ring++) {
        for (let i = 0; i < AROUND; i++) {
            const up = ring / RINGS;
            const round = i / AROUND;
            const point = placeOnHead(up, round);
            points.push(point);
            normals.push(findNormal(point, placeOnHead(Math.min(1, up + 1e-3), round), placeOnHead(Math.max(0, up - 1e-3), round), placeOnHead(up, round + 1e-3), placeOnHead(up, round - 1e-3)));
        }
    }
    return { lines: createLines(points, normals), surface: createSurface(points, normals) };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

type Point = readonly [x: number, y: number, z: number];

const RINGS = 46;
const AROUND = 48;
const SCALE = 1.12;
/** How thick a line is, and how far out from the surface its middle is. */
const LINE_RADIUS = 0.0022;
const LINE_SIDES = 3;
/** Heights are measured from the chin, at 0, to the crown, at 1. */
const NECK_HEIGHT = -0.36;
const HEAD_SIZE = 0.62;

/** The head's outline at a few heights: half its width, and how far it reaches to the front and to the back. */
const OUTLINE: readonly (readonly [height: number, width: number, front: number, back: number])[] = [
    [-0.36, 0.150, 0.110, 0.150], [-0.28, 0.112, 0.082, 0.128], [-0.14, 0.102, 0.078, 0.118], [-0.05, 0.104, 0.100, 0.118], [-0.01, 0.112, 0.170, 0.122],
    [0.05, 0.128, 0.205, 0.130], [0.15, 0.148, 0.205, 0.145], [0.26, 0.164, 0.204, 0.172], [0.38, 0.178, 0.205, 0.206], [0.50, 0.188, 0.205, 0.232],
    [0.62, 0.196, 0.216, 0.245], [0.74, 0.192, 0.204, 0.238], [0.84, 0.168, 0.172, 0.205], [0.92, 0.126, 0.124, 0.152], [0.97, 0.076, 0.072, 0.092], [1, 0.004, 0.004, 0.004],
];

/** Returns the point that's `up` of the way from the neck's foot to the crown, and `round` of the way round from the back. */
function placeOnHead(up: number, round: number): Point {
    // Closer together toward the crown, where the head curves the most
    const height = NECK_HEIGHT + (1 - NECK_HEIGHT) * (1 - (1 - up) ** 1.25);
    // Closer together at the front, where the face is
    const even = (round - 0.5) * 2 * Math.PI;
    const angle = even - 0.42 * Math.sin(even);
    const [width, front, back] = readOutline(height);
    const cos = Math.cos(angle);
    let x = width * Math.sin(angle);
    let z = cos > 0 ? front * cos ** 0.8 : back * cos;
    if (cos > 0) z += findFace(Math.abs(x), height) * Math.min(1, cos * 3);
    // The ears
    x += Math.sign(x) * 0.030 * bump(z + 0.015, 0.026) * bump(height - 0.45, 0.085);
    return [x * SCALE, (height - NECK_HEIGHT) * HEAD_SIZE * SCALE, z * SCALE];
}

/** Returns how far the face stands out at a place on it, by how far that is from the middle, and how high. */
function findFace(side: number, height: number): number {
    // The nose rises from between the eyes to its tip, and then stops short
    const down = Math.max(0, Math.min(1, (0.57 - height) / 0.205));
    const under = Math.max(0, Math.min(1, (height - 0.315) / 0.05));
    const nose = 0.078 * down ** 1.3 * under * bump(side, 0.018 + 0.016 * down);
    const nostrils = 0.018 * bump(side - 0.03, 0.013) * bump(height - 0.355, 0.026);
    const sockets = -0.036 * bump(side - 0.072, 0.036) * bump(height - 0.505, 0.050);
    const eyes = 0.020 * bump(side - 0.070, 0.022) * bump(height - 0.500, 0.026);
    const brow = 0.014 * bump(side - 0.065, 0.050) * bump(height - 0.590, 0.032);
    const cheeks = 0.013 * bump(side - 0.110, 0.034) * bump(height - 0.385, 0.060);
    const lips = 0.019 * bump(side, 0.045) * (bump(height - 0.247, 0.021) + bump(height - 0.192, 0.024));
    const mouth = -0.014 * bump(side, 0.052) * bump(height - 0.220, 0.010);
    const chin = 0.016 * bump(side, 0.045) * bump(height - 0.075, 0.050);
    return nose + nostrils + sockets + eyes + brow + cheeks + lips + mouth + chin;
}

/** A smooth hill, 1 high at 0, and nearly gone two widths out. */
function bump(away: number, width: number): number {
    return Math.exp(-((away / width) ** 2));
}

/** Returns the outline at a height, on a smooth curve through the table. */
function readOutline(height: number): Point {
    let i = 1;
    while (i < OUTLINE.length - 1 && OUTLINE[i][0] < height) i++;
    const share = (height - OUTLINE[i - 1][0]) / (OUTLINE[i][0] - OUTLINE[i - 1][0]);
    const read = (column: 1 | 2 | 3): number => {
        const [before, from, to, after] = [i - 2, i - 1, i, i + 1].map((row) => OUTLINE[Math.max(0, Math.min(OUTLINE.length - 1, row))][column]);
        return from + 0.5 * share * (to - before + share * (2 * before - 5 * from + 4 * to - after + share * (3 * (from - to) + after - before)));
    };
    return [read(1), read(2), read(3)];
}

function findNormal(point: Point, above: Point, below: Point, left: Point, right: Point): Point {
    const [ax, ay, az] = [above[0] - below[0], above[1] - below[1], above[2] - below[2]];
    const [bx, by, bz] = [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
    const normal = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
    const size = Math.hypot(normal[0], normal[1], normal[2]);
    if (size < 1e-9) return [0, 1, 0];
    // Outward, whichever way the two directions happen to turn
    const isOutward = normal[0] * point[0] + normal[2] * point[2] >= 0;
    return [normal[0] / size, normal[1] / size, normal[2] / size].map((each) => (isOutward ? each : -each)) as unknown as Point;
}

function createSurface(points: readonly Point[], normals: readonly Point[]): Geometry3D {
    const indices: number[] = [];
    for (let ring = 0; ring < RINGS; ring++) {
        for (let i = 0; i < AROUND; i++) {
            const a = ring * AROUND + i;
            const b = ring * AROUND + ((i + 1) % AROUND);
            indices.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
        }
    }
    return createGeometry(points.flat(), normals.flat(), indices);
}

/** Creates a thin tube along every ring, and along every line from the neck to the crown. */
function createLines(points: readonly Point[], normals: readonly Point[]): Geometry3D {
    const positions: number[] = [];
    const tubeNormals: number[] = [];
    const indices: number[] = [];
    for (let ring = 0; ring <= RINGS; ring++) {
        for (let i = 0; i < AROUND; i++) {
            const at = ring * AROUND + i;
            if (ring < RINGS) addLine(at, ring * AROUND + ((i + 1) % AROUND));
            // Every other line stops short of the crown, where they would all run together
            if (ring < (i % 2 === 0 ? RINGS : RINGS - 5)) addLine(at, at + AROUND);
        }
    }
    return createGeometry(positions, tubeNormals, indices);

    function addLine(from: number, to: number): void {
        const [start, end, out] = [points[from], points[to], normals[from]];
        const along = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
        const length = Math.hypot(along[0], along[1], along[2]);
        if (length < 1e-6) return;
        const across = [along[1] * out[2] - along[2] * out[1], along[2] * out[0] - along[0] * out[2], along[0] * out[1] - along[1] * out[0]].map((each) => each / length);
        const first = positions.length / 3;
        for (let side = 0; side < LINE_SIDES; side++) {
            const cos = Math.cos((side / LINE_SIDES) * 2 * Math.PI);
            const sin = Math.sin((side / LINE_SIDES) * 2 * Math.PI);
            const normal = [0, 1, 2].map((axis) => out[axis] * cos + across[axis] * sin);
            for (const point of [start, end]) {
                positions.push(point[0] + normal[0] * LINE_RADIUS, point[1] + normal[1] * LINE_RADIUS, point[2] + normal[2] * LINE_RADIUS);
                tubeNormals.push(normal[0], normal[1], normal[2]);
            }
        }
        for (let side = 0; side < LINE_SIDES; side++) {
            const a = first + side * 2;
            const b = first + ((side + 1) % LINE_SIDES) * 2;
            indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
    }
}

function createGeometry(positions: readonly number[], normals: readonly number[], indices: readonly number[]): Geometry3D {
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array((positions.length / 3) * 2),
        indices: new Uint32Array(indices),
    });
}
