import { Geometry3D } from '@pixi/3d';
import { type Block, type Extent, type FloorPoint, type Frame, isInBox, toMuseum } from '../data';
import { type ListBoxesNear, measureOpenness, type ReadShade, toShade } from './openness';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** What's round a set of blocks, for the soft shade on them. */
export interface Surroundings {
    /** The blocks that they could be up against. */
    readonly blocks: readonly Block[];
    /** Finds the same blocks, as the straight boxes that keep light off a point. */
    readonly listBoxesNear: ListBoxesNear;
    /** Returns each point's shade in turn, where they've been worked out already. Without it, they're worked out from the boxes. */
    readonly readShade?: ReadShade;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates one geometry that holds every block, so they all draw at once.
 * Its texture coordinates are in metres, so a texture that repeats runs on
 * from one block to the next. A block that's bent round a circle is cut into
 * lengths, and lit as the smooth curve that it stands for.
 *
 * With `surroundings`, its vertex colours hold a soft shade, darker where
 * those blocks keep the light off, such as in a corner or under a balcony.
 * It's worked out once, so it costs nothing each frame. Each face is cut
 * into squares for it, on one grid across the building, so the shade runs on
 * between blocks too. Any part of a face that's buried against a surrounding
 * block is left out, so the seam between two lengths of wall doesn't show.
 * Without `surroundings`, the geometry has no vertex colours.
 */
export function createBlocksGeometry(blocks: readonly Block[], surroundings?: Surroundings): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    // A place on the block's own axes, and the same place in the museum
    const point = [0, 0, 0];
    const place: FloorPoint = { x: 0, z: 0 };
    const direction: FloorPoint = { x: 0, z: 0 };

    for (const block of blocks) {
        const beside = surroundings?.blocks.filter((each) => each.frame === block.frame && isBeside(each, block));
        for (const face of FACES) {
            if (!isLost(block, face)) addFace(block, face, beside);
        }
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        colors: surroundings === undefined ? undefined : new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    function addFace(block: Block, { axis, side, u, v }: Face, beside: readonly Block[] | undefined): void {
        const { frame, southRise = 0, eastRise = 0 } = block;
        const low = [block.minX, block.minY, block.minZ];
        const high = [block.maxX, block.maxY, block.maxZ];
        const slopeX = eastRise / (block.maxX - block.minX);
        const slopeZ = southRise / (block.maxZ - block.minZ);
        // The top and bottom of a block that climbs lean back with its slope
        const normal = [0, 0, 0];
        normal[axis] = axis === 1 ? side / Math.hypot(1, slopeX, slopeZ) : side;
        if (axis === 1) {
            normal[0] = -slopeX * normal[1];
            normal[2] = -slopeZ * normal[1];
        }
        // The blocks that this face is up against, each as the rectangle that it covers
        const outside = (side > 0 ? high[axis] : low[axis]) + side * 0.005;
        const covers = beside?.map(listEdges).filter((edges) => edges[axis][0] < outside && edges[axis][1] > outside) ?? [];
        const cutsU = cutFace(u);
        const cutsV = cutFace(v);
        const first = positions.length / 3;
        const shades: number[] = [];
        for (const atV of cutsV) {
            for (const atU of cutsU) {
                putPoint(atU, atV, 0);
                positions.push(place.x, point[1], place.z);
                turnToMuseum(frame, point[0], normal[0], normal[2], direction);
                normals.push(direction.x, normal[1], direction.z);
                // A floor's texture runs on across the museum, and a wall's runs along the wall and up it
                if (axis === 1) uvs.push(place.x, place.z);
                else uvs.push(axis === 0 ? point[2] : point[0], point[1]);
                if (surroundings !== undefined) shades.push(surroundings.readShade?.() ?? measureShade(atU, atV));
            }
        }
        if (surroundings !== undefined) {
            if (surroundings.readShade === undefined) fillBuriedShades(shades, cutsU.length);
            for (const shade of shades) colors.push(shade, shade, shade, 1);
        }
        for (let row = 0; row < cutsV.length - 1; row++) {
            for (let column = 0; column < cutsU.length - 1; column++) {
                if (isCovered((cutsU[column] + cutsU[column + 1]) / 2, (cutsV[row] + cutsV[row + 1]) / 2)) continue;
                const a = first + row * cutsU.length + column;
                const b = a + 1;
                const c = a + cutsU.length;
                const d = c + 1;
                // Anticlockwise, seen from outside the block
                if (side > 0) indices.push(a, b, d, a, d, c);
                else indices.push(a, d, b, a, c, d);
            }
        }

        /** Finds a place on the face, or a little way out from it. */
        function putPoint(atU: number, atV: number, out: number): void {
            point[axis] = (side > 0 ? high[axis] : low[axis]) + side * out;
            point[u] = atU;
            point[v] = atV;
            point[1] += slopeX * (point[0] - block.minX) + slopeZ * (point[2] - block.minZ);
            toMuseum(frame, point[0], point[2], place);
        }

        function cutFace(along: 0 | 1 | 2): number[] {
            const isBent = along === 0 && frame?.radius !== undefined;
            if (beside === undefined && !isBent) return [low[along], high[along]];
            // A small circle needs shorter lengths to look round
            const grid = isBent ? Math.min(GRID, (frame.radius ?? 1) * WIDEST_ANGLE) : GRID;
            return cutAlong(low[along], high[along], grid, covers.flatMap((edges) => edges[along]));
        }

        /**
         * Measures the shade a little out from the face, and to one side of the point, to be clear of the blocks that it touches.
         * It tries the side nearer the middle of the face first. A point that's buried on every side has no shade of its own.
         */
        function measureShade(atU: number, atV: number): number {
            const inU = atU < (low[u] + high[u]) / 2 ? CLEARANCE : -CLEARANCE;
            const inV = atV < (low[v] + high[v]) / 2 ? CLEARANCE : -CLEARANCE;
            for (const [stepU, stepV] of [[inU, inV], [-inU, inV], [inU, -inV], [-inU, -inV]]) {
                if (isCovered(atU + stepU, atV + stepV)) continue;
                putPoint(atU + stepU, atV + stepV, CLEARANCE);
                const near = surroundings?.listBoxesNear(place.x, point[1], place.z) ?? [];
                if (near.some((box) => isInBox(box, place.x, point[1], place.z))) continue;
                return toShade(measureOpenness(near, place.x, point[1], place.z, direction.x, normal[1], direction.z));
            }
            return NaN;
        }

        function isCovered(atU: number, atV: number): boolean {
            return covers.some((edges) => edges[u][0] < atU && edges[u][1] > atU && edges[v][0] < atV && edges[v][1] > atV);
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The grid that faces are cut on, in metres. */
const GRID = 0.5;
/** The most that one length of a small bend can turn through, in radians. */
const WIDEST_ANGLE = Math.PI / 14;
const CLEARANCE = 0.03;

/** A side of a block: the axis it faces along, and the two axes it reaches along, in the order that makes its corners run anticlockwise. */
interface Face {
    readonly axis: 0 | 1 | 2;
    readonly side: 1 | -1;
    readonly u: 0 | 1 | 2;
    readonly v: 0 | 1 | 2;
}

const FACES: readonly Face[] = [
    { axis: 0, side: 1, u: 1, v: 2 }, { axis: 0, side: -1, u: 1, v: 2 },
    { axis: 1, side: 1, u: 2, v: 0 }, { axis: 1, side: -1, u: 2, v: 0 },
    { axis: 2, side: 1, u: 0, v: 1 }, { axis: 2, side: -1, u: 0, v: 1 },
];

/** Whether a face of a bent block never shows: where the two ends of a full circle meet, and the point at the middle of a disc. */
function isLost({ frame, minX, maxX, maxZ }: Block, { axis, side }: Face): boolean {
    if (frame?.radius === undefined) return false;
    if (axis === 0) return maxX - minX > 2 * Math.PI * frame.radius - 1e-6;
    return axis === 2 && side > 0 && maxZ > frame.radius - 1e-6;
}

/** Turns a direction on a block's axes, at `x` along them, into one in the museum. */
function turnToMuseum(frame: Frame | undefined, x: number, alongX: number, alongZ: number, out: FloorPoint): void {
    const turn = frame === undefined ? 0 : frame.radius === undefined ? frame.turn : frame.turn + x / frame.radius + Math.PI / 2;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    out.x = alongX * cos - alongZ * sin;
    out.z = alongX * sin + alongZ * cos;
}

/** Returns where a face is cut, from its low edge to its high one: at `edges`, and on the grid, but for a cut that would leave a sliver. */
function cutAlong(low: number, high: number, grid: number, edges: readonly number[]): number[] {
    const cuts = [low, high, ...new Set(edges.filter((edge) => edge > low && edge < high))];
    const fixed = cuts.length;
    for (let at = Math.ceil(low / grid) * grid; at < high; at += grid) {
        let isClear = true;
        for (let i = 0; i < fixed; i++) isClear &&= Math.abs(cuts[i] - at) > 0.1 * grid;
        if (isClear) cuts.push(at);
    }
    return cuts.sort((a, b) => a - b);
}

/** Gives each point that's buried in another block the shade of the points beside it, so that no dark patch spreads from it to where the face comes out. */
function fillBuriedShades(shades: number[], columns: number): void {
    let isAnyLeft = shades.some(Number.isNaN);
    while (isAnyLeft) {
        const before = [...shades];
        let filledCount = 0;
        isAnyLeft = false;
        for (let i = 0; i < before.length; i++) {
            if (!Number.isNaN(before[i])) continue;
            const column = i % columns;
            const beside = [column > 0 ? before[i - 1] : NaN, column < columns - 1 ? before[i + 1] : NaN, before[i - columns] ?? NaN, before[i + columns] ?? NaN]
                .filter((shade) => !Number.isNaN(shade));
            if (beside.length === 0) {
                isAnyLeft = true;
                continue;
            }
            shades[i] = beside.reduce((sum, shade) => sum + shade, 0) / beside.length;
            filledCount++;
        }
        // The whole face is buried
        if (filledCount === 0) return void shades.fill(toShade(0));
    }
}

/** Returns a block's low and high edges, along its own x, y and z. */
function listEdges(block: Block): readonly Extent[] {
    return [[block.minX, block.maxX], [block.minY, block.maxY], [block.minZ, block.maxZ]];
}

/** Whether two blocks on the same axes touch, or nearly do. */
function isBeside(each: Block, block: Block): boolean {
    return each.minX < block.maxX + 0.1 && each.maxX > block.minX - 0.1
        && each.minY < block.maxY + 0.1 && each.maxY > block.minY - 0.1
        && each.minZ < block.maxZ + 0.1 && each.maxZ > block.minZ - 0.1;
}
