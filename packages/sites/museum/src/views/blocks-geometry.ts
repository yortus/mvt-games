import { Geometry3D } from '@pixi/3d';
import type { Block, Extent } from '../data';
import { measureOpenness, REACH } from './openness';

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates one geometry that holds every block, so they all draw at once.
 * Its texture coordinates are in metres, so a texture that repeats runs on
 * from one block to the next.
 *
 * With `surroundings`, its vertex colours hold a soft shade, darker where
 * those blocks keep the light off, such as in a corner or under a balcony.
 * It's worked out once, so it costs nothing each frame. Each face is cut
 * into squares for it, on one grid across the building, so the shade runs on
 * between blocks too. Any part of a face that's buried against a surrounding
 * block is left out, so the seam between two lengths of wall doesn't show.
 * Without `surroundings`, the geometry has no vertex colours, and it's whole.
 */
export function createBlocksGeometry(blocks: readonly Block[], surroundings?: readonly Block[]): Geometry3D {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const point = [0, 0, 0];

    for (const block of blocks) {
        const nearby = surroundings?.filter((each) => isNear(each, block));
        for (const face of FACES) addFace(block, face, nearby);
    }
    return new Geometry3D({
        positions: new Float32Array(positions),
        normals: new Float32Array(normals),
        uvs: new Float32Array(uvs),
        colors: surroundings === undefined ? undefined : new Float32Array(colors),
        indices: new Uint32Array(indices),
    });

    function addFace(block: Block, { axis, side, u, v }: Face, nearby: readonly Block[] | undefined): void {
        const low = [block.minX, block.minY, block.minZ];
        const high = [block.maxX, block.maxY, block.maxZ];
        const middle = [0, 1, 2].map((each) => (low[each] + high[each]) / 2);
        const { southRise = 0 } = block;
        const slope = southRise / (block.maxZ - block.minZ);
        // The top and bottom of a block that climbs lean back with its slope
        const normal = [0, 0, 0];
        normal[axis] = side / Math.hypot(1, axis === 1 ? slope : 0);
        if (axis === 1) normal[2] = -slope * normal[1];
        // The blocks that this face is up against, each as the rectangle that it covers
        const outside = (side > 0 ? high[axis] : low[axis]) + side * 0.005;
        const covers = nearby?.map(listEdges).filter((edges) => edges[axis][0] < outside && edges[axis][1] > outside) ?? [];
        const cutsU = nearby === undefined ? [low[u], high[u]] : cutFace(low[u], high[u], covers.flatMap((edges) => edges[u]));
        const cutsV = nearby === undefined ? [low[v], high[v]] : cutFace(low[v], high[v], covers.flatMap((edges) => edges[v]));
        const first = positions.length / 3;
        for (const atV of cutsV) {
            for (const atU of cutsU) {
                point[axis] = side > 0 ? high[axis] : low[axis];
                point[u] = atU;
                point[v] = atV;
                const rise = slope * (point[2] - block.minZ);
                positions.push(point[0], point[1] + rise, point[2]);
                normals.push(normal[0], normal[1], normal[2]);
                // A wall's texture runs along the wall and up it
                uvs.push(axis === 0 ? point[2] : point[0], axis === 1 ? point[2] : point[1]);
                if (nearby === undefined) continue;
                const shade = DARKEST + (1 - DARKEST) * measureOpennessAt(atU, atV, rise, nearby);
                colors.push(shade, shade, shade, 1);
            }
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

        /**
         * Measures a little out from the face, and to one side of the point, to be clear of the blocks that it touches.
         * It tries the side nearer the middle of the face first. A point that's covered on every side doesn't show.
         */
        function measureOpennessAt(atU: number, atV: number, rise: number, blocksNearby: readonly Block[]): number {
            const inU = atU < middle[u] ? CLEARANCE : -CLEARANCE;
            const inV = atV < middle[v] ? CLEARANCE : -CLEARANCE;
            for (const [stepU, stepV] of [[inU, inV], [-inU, inV], [inU, -inV], [-inU, -inV]]) {
                if (isCovered(atU + stepU, atV + stepV)) continue;
                point[axis] = (side > 0 ? high[axis] : low[axis]) + side * CLEARANCE;
                point[u] = atU + stepU;
                point[v] = atV + stepV;
                return measureOpenness(blocksNearby, point[0], point[1] + rise, point[2], normal[0], normal[1], normal[2]);
            }
            return 0;
        }

        function isCovered(atU: number, atV: number): boolean {
            return covers.some((edges) => edges[u][0] < atU && edges[u][1] > atU && edges[v][0] < atV && edges[v][1] > atV);
        }
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much light reaches the tightest corner, where 1 is all of it. */
const DARKEST = 0.35;
/** The grid that faces are cut on, in metres. */
const GRID = 0.5;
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

/** Returns where a face is cut, from its low edge to its high one: at `edges`, and on the grid, but for a cut that would leave a sliver. */
function cutFace(low: number, high: number, edges: readonly number[]): number[] {
    const cuts = [low, high, ...new Set(edges.filter((edge) => edge > low && edge < high))];
    const fixed = cuts.length;
    for (let at = Math.ceil(low / GRID) * GRID; at < high; at += GRID) {
        let isClear = true;
        for (let i = 0; i < fixed; i++) isClear &&= Math.abs(cuts[i] - at) > 0.05;
        if (isClear) cuts.push(at);
    }
    return cuts.sort((a, b) => a - b);
}

/** Returns a block's low and high edges, along x, y and z. */
function listEdges(block: Block): readonly Extent[] {
    return [[block.minX, block.maxX], [block.minY, block.maxY], [block.minZ, block.maxZ]];
}

/** Whether `each` is close enough to `block` to keep light off it. */
function isNear(each: Block, block: Block): boolean {
    return each.minX < block.maxX + REACH && each.maxX > block.minX - REACH
        && each.minY < block.maxY + REACH && each.maxY > block.minY - REACH
        && each.minZ < block.maxZ + REACH && each.maxZ > block.minZ - REACH;
}
