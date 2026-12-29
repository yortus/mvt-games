import { Geometry3D } from '@pixi/3d';
import type { Point } from './mesh-parts';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface ImpossibleTriangleOptions {
    /** Where the eye is of someone who sees it join up, from the middle of the sculpture's foot. */
    readonly eye: Point;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates three square beams, each at right angles to the last, that seem to
 * join up as a triangle from one place. Really they never meet: the last beam
 * ends right in front of the first, on the way to the eye.
 *
 * Returns three geometries, for the faces across each of the three beams'
 * directions. Drawn in three flat colours, the two ends match where they
 * seem to join. A light would shade them each in its own way.
 */
export function createImpossibleTriangle({ eye }: ImpossibleTriangleOptions): readonly Geometry3D[] {
    // Its middle is as high as it needs to be for its lowest corner to touch the plinth
    let middleHeight = 0.5;
    for (let i = 0; i < 12; i++) {
        const lowest = Math.min(...listFaces(eye, middleHeight).flatMap((face) => face.corners.map((corner) => corner[1])));
        middleHeight -= lowest;
    }
    const faces = listFaces(eye, middleHeight);
    return [0, 1, 2].map((axis) => createGeometry(faces.filter((face) => face.axis === axis)));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How long each beam is, in beams' widths, and how wide it is, in metres. */
const LENGTH = 4;
const WIDTH = 0.19;

interface Face {
    /** The beam's direction that it lies across: 0, 1 or 2. */
    readonly axis: number;
    readonly corners: readonly Point[];
}

/** The space on one side of a plane: every point whose dot product with `normal` is at least `least`. */
interface HalfSpace {
    readonly normal: Point;
    readonly least: number;
}

/**
 * Lists the beams' faces. They're worked out in beams' widths, along the three
 * beams' own directions, where the way to the eye is (1, 1, 1). Seen from very
 * far away along that, the end of the last beam would cover the start of the
 * first exactly.
 */
function listFaces(eye: Point, middleHeight: number): Face[] {
    const near = LENGTH + 1;
    // The boxes touch but never overlap, and a face that two of them share is left out. A hidden face would show as a thin line along its edge
    const boxes = [
        listBoxFaces([0, 0, 0], [LENGTH, 1, 1], ['+0']),
        listBoxFaces([LENGTH, 0, 0], [near, 1, 1], ['-0', '+1']),
        listBoxFaces([LENGTH, 1, 0], [near, LENGTH, 1], ['-1', '+1']),
        listBoxFaces([LENGTH, LENGTH, 0], [near, near, 1], ['-1', '+2']),
    ];
    // The last beam covers part of the first, so that part is cut out of it, straight along the way to the eye. That leaves three pieces
    const last = listBoxFaces([LENGTH, LENGTH, 1], [near, near, near], ['-2']);
    const lowerHalf = clip(last, { normal: [1, -1, 0], least: 0 }, false);
    const pieces = [
        clip(last, { normal: [-1, 1, 0], least: 0 }, false),
        clip(lowerHalf, { normal: [-1, 0, 1], least: 0 }, true),
        clip(lowerHalf, { normal: [1, 0, -1], least: 1 }, true),
        [{ axis: 2, corners: [[LENGTH, LENGTH, LENGTH - 1], [near, near, LENGTH], [near, near, near], [LENGTH, LENGTH, LENGTH]] as Point[] }],
    ];
    const place = createPlacer(eye, middleHeight);
    return [...boxes, ...pieces].flat().map((face) => ({ axis: face.axis, corners: face.corners.map(place) }));
}

/** A side of a box: its low or high end along one of the three directions. */
type BoxSide = '-0' | '+0' | '-1' | '+1' | '-2' | '+2';

/** Lists a box's faces, each anticlockwise as seen from outside, without the sides in `open`. */
function listBoxFaces(low: Point, high: Point, open: readonly BoxSide[]): Face[] {
    const faces: Face[] = [];
    for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3;
        const v = (axis + 2) % 3;
        for (const isHigh of [false, true]) {
            if (open.includes(`${isHigh ? '+' : '-'}${axis}` as BoxSide)) continue;
            const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([atU, atV]): Point => {
                const corner: [number, number, number] = [0, 0, 0];
                corner[axis] = isHigh ? high[axis] : low[axis];
                corner[u] = atU === 1 ? high[u] : low[u];
                corner[v] = atV === 1 ? high[v] : low[v];
                return corner;
            });
            faces.push({ axis, corners: isHigh ? corners : corners.reverse() });
        }
    }
    return faces;
}

/** Cuts a solid down to what's in a half space. With `isClosed`, a face closes the cut. */
function clip(faces: readonly Face[], { normal, least }: HalfSpace, isClosed: boolean): Face[] {
    const edge: Point[] = [];
    const left = faces.map((face): Face => {
        const corners: Point[] = [];
        face.corners.forEach((corner, i) => {
            const next = face.corners[(i + 1) % face.corners.length];
            const [here, there] = [dot(corner, normal) - least, dot(next, normal) - least];
            if (here >= -1e-9) corners.push(corner);
            if (Math.abs(here) <= 1e-9) edge.push(corner);
            if ((here > 1e-9 && there < -1e-9) || (here < -1e-9 && there > 1e-9)) {
                const share = here / (here - there);
                const cut: Point = [
                    corner[0] + (next[0] - corner[0]) * share, corner[1] + (next[1] - corner[1]) * share, corner[2] + (next[2] - corner[2]) * share,
                ];
                corners.push(cut);
                edge.push(cut);
            }
        });
        return { ...face, corners };
    }).filter((face) => face.corners.length > 2);
    if (isClosed) left.push({ axis: 2, corners: sortRound(edge, normal) });
    return left;
}

/** Puts the corners of a cut in order round it, clockwise as seen along `normal`, which points into the solid. Repeats are left out. */
function sortRound(points: readonly Point[], normal: Point): Point[] {
    const corners = points.filter((point, i) => points.findIndex((other) => Math.hypot(point[0] - other[0], point[1] - other[1], point[2] - other[2]) < 1e-6) === i);
    const findMiddle = (axis: number): number => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length;
    const middle: Point = [findMiddle(0), findMiddle(1), findMiddle(2)];
    const across = subtract(corners[0], middle);
    const other = cross(normal, across);
    const findAngle = (point: Point): number => {
        const off = subtract(point, middle);
        return Math.atan2(dot(off, other) / Math.hypot(...normal), dot(off, across));
    };
    return corners.sort((a, b) => findAngle(b) - findAngle(a));
}

/**
 * Returns a function that turns a point in beams' widths into one in metres,
 * from the middle of the sculpture's foot. It turns the beams so that (1, 1, 1)
 * points to the eye. Then it moves each point along its own line to the eye, so
 * the eye sees what it would from very far away. That makes a nearer part a
 * little smaller.
 */
function createPlacer(eye: Point, middleHeight: number): (point: Point) => Point {
    const middle: Point = [0, middleHeight, 0];
    const way = subtract(eye, middle);
    const distance = Math.hypot(...way);
    const toEye: Point = [way[0] / distance, way[1] / distance, way[2] / distance];
    const levelSize = Math.hypot(toEye[0], toEye[2]);
    const right: Point = [toEye[2] / levelSize, 0, -toEye[0] / levelSize];
    const up = cross(toEye, right);
    // The three beams' directions, as the eye sees them: along the foot of the triangle, then up to its top, then back down
    const turns = [0, 1, 2].map((axis) => (axis * 2 * Math.PI) / 3);
    const spread = Math.sqrt(2 / 3) * WIDTH;
    const project = (point: Point): Point => [
        spread * (point[0] * Math.cos(turns[0]) + point[1] * Math.cos(turns[1]) + point[2] * Math.cos(turns[2])),
        spread * (point[0] * Math.sin(turns[0]) + point[1] * Math.sin(turns[1]) + point[2] * Math.sin(turns[2])),
        (WIDTH * (point[0] + point[1] + point[2])) / Math.sqrt(3),
    ];
    // The middle of the three corners is the middle of the triangle
    const corners = [project([0.5, 0.5, 0.5]), project([LENGTH + 0.5, 0.5, 0.5]), project([LENGTH + 0.5, LENGTH + 0.5, 0.5])];
    const offX = (corners[0][0] + corners[1][0] + corners[2][0]) / 3;
    const offY = (corners[0][1] + corners[1][1] + corners[2][1]) / 3;
    const offDepth = (WIDTH * (3 * LENGTH + 3)) / (2 * Math.sqrt(3));
    return (point) => {
        const [x, y, depth] = project(point);
        const near = depth - offDepth;
        const share = (distance - near) / distance;
        const [atX, atY] = [(x - offX) * share, (y - offY) * share];
        return [
            middle[0] + right[0] * atX + up[0] * atY + toEye[0] * near,
            middle[1] + right[1] * atX + up[1] * atY + toEye[1] * near,
            middle[2] + right[2] * atX + up[2] * atY + toEye[2] * near,
        ];
    };
}

function createGeometry(faces: readonly Face[]): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];
    for (const { corners } of faces) {
        const first = positions.length / 3;
        const normal = cross(subtract(corners[1], corners[0]), subtract(corners[2], corners[0]));
        const size = Math.hypot(...normal) || 1;
        for (const corner of corners) {
            positions.push(...corner);
            normals.push(normal[0] / size, normal[1] / size, normal[2] / size);
        }
        for (let i = 2; i < corners.length; i++) indices.push(first, first + i - 1, first + i);
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        // A plain colour has no use for these. But a mesh without them would need a shader of its own, and compiling that holds up a frame for a moment
        uvs: new Float32Array((positions.length / 3) * 2),
        indices: new Uint32Array(indices),
    });
}

function subtract(a: Point, b: Point): Point {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function dot(a: Point, b: Point): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Point, b: Point): Point {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
