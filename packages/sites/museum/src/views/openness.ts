import type { Box } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/**
 * Returns the boxes close enough to a point to keep light off it, and
 * perhaps a few that are just too far away. The list is only to read, since
 * every point nearby gets the same one.
 */
export type ListBoxesNear = (x: number, y: number, z: number) => readonly Box[];

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns how open the building is round a point on a surface, from 0 in a
 * tight corner to 1 in the open. It looks in a fixed set of directions, out
 * to `REACH` metres, for the boxes that would keep light off the point. A
 * nearer box counts for more.
 */
export function measureOpenness(
    boxes: readonly Box[],
    x: number, y: number, z: number,
    normalX: number, normalY: number, normalZ: number,
): number {
    // Most of them are all behind the surface, or too far away, and keep no light off it
    const inFront = boxes.filter((box) => {
        const dx = box.x - x;
        const dz = box.z - z;
        const out = dx * normalX + dz * normalZ + Math.max((box.minY - y) * normalY, (box.maxY - y) * normalY)
            + Math.abs(box.cos * normalX + box.sin * normalZ) * box.halfLength + Math.abs(box.cos * normalZ - box.sin * normalX) * box.halfWidth;
        if (out <= 0) return false;
        const gapAlong = Math.max(0, Math.abs(dx * box.cos + dz * box.sin) - box.halfLength);
        const gapAcross = Math.max(0, Math.abs(dz * box.cos - dx * box.sin) - box.halfWidth);
        const gapUp = Math.max(0, box.minY - y, y - box.maxY);
        return gapAlong ** 2 + gapAcross ** 2 + gapUp ** 2 < REACH ** 2;
    });
    // Nor is there any point in looking behind the surface, which is about half of the directions
    let count = 0;
    for (let i = 0; i < DIRECTION_COUNT; i++) {
        // Light that arrives square on counts for more than light that grazes the surface
        const weight = DIRECTIONS[i][0] * normalX + DIRECTIONS[i][1] * normalY + DIRECTIONS[i][2] * normalZ;
        if (weight <= 0.05) continue;
        LOOKED[count] = i;
        WEIGHTS[count] = weight;
        NEAREST[count] = REACH;
        count++;
    }
    for (const box of inFront) lookForBox(box, x, y, z, count);
    let open = 0;
    let total = 0;
    for (let i = 0; i < count; i++) {
        open += (NEAREST[i] / REACH) * WEIGHTS[i];
        total += WEIGHTS[i];
    }
    return open / total;
}

/**
 * Creates a quick way to find the boxes near a point. It divides the building
 * into cubes, and lists the boxes near each cube once, the first time that a
 * point in it comes up. The museum has thousands of boxes, and tens of
 * thousands of points, so to try every box for every point would take
 * seconds.
 */
export function createBoxFinder(boxes: readonly Box[]): ListBoxesNear {
    const boxesByCube = new Map<string, readonly Box[]>();
    return (x, y, z) => {
        const cubeX = Math.floor(x / CUBE);
        const cubeY = Math.floor(y / CUBE);
        const cubeZ = Math.floor(z / CUBE);
        const key = `${cubeX} ${cubeY} ${cubeZ}`;
        let near = boxesByCube.get(key);
        if (near === undefined) {
            const [low, high] = [cubeY * CUBE - REACH, (cubeY + 1) * CUBE + REACH];
            const middleX = (cubeX + 0.5) * CUBE;
            const middleZ = (cubeZ + 0.5) * CUBE;
            const toCorner = CUBE * Math.SQRT1_2;
            near = boxes.filter((box) => (
                box.minY < high && box.maxY > low && (box.x - middleX) ** 2 + (box.z - middleZ) ** 2 < (box.reach + REACH + toCorner) ** 2
            ));
            boxesByCube.set(key, near);
        }
        return near;
    };
}

/** Returns how light a point's shade is, from how open the building is round it. It's 1 where nothing keeps light off it. */
export function toShade(openness: number): number {
    return DARKEST + (1 - DARKEST) * openness;
}

/** How far a point's surroundings matter to its openness, in metres. */
export const REACH = 3;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How much light reaches the tightest corner, where 1 is all of it. */
const DARKEST = 0.35;
/** How wide the cubes are that the boxes are listed by, in metres. */
const CUBE = 1;
const DIRECTION_COUNT = 32;
/** Directions spread evenly round a sphere, along a spiral from its top to its bottom. */
const DIRECTIONS: readonly (readonly [number, number, number])[] = Array.from({ length: DIRECTION_COUNT }, (_, i) => {
    const y = 1 - (2 * i + 1) / DIRECTION_COUNT;
    const radius = Math.sqrt(1 - y * y);
    // Started part way round, so that no direction runs exactly along an axis
    const turn = 0.5 + i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(turn) * radius, y, Math.sin(turn) * radius];
});
/** The directions to look in from the point that's being measured, by their places in `DIRECTIONS`, and how much each counts. */
const LOOKED = new Uint8Array(DIRECTION_COUNT);
const WEIGHTS = new Float64Array(DIRECTION_COUNT);
/** How far it is to the nearest box in each of those directions. */
const NEAREST = new Float64Array(DIRECTION_COUNT);

/**
 * Looks for a box from a point in the first `count` directions of `LOOKED`, and shortens the distances
 * in `NEAREST` where it finds it. It's `measureToBox` for many directions at
 * once: what depends only on the box and the point is worked out once, which
 * matters with millions of lines to try as the museum opens.
 */
function lookForBox({ x: boxX, z: boxZ, cos, sin, halfLength, halfWidth, minY, maxY }: Box, x: number, y: number, z: number, count: number): void {
    const dx = x - boxX;
    const dz = z - boxZ;
    const along = dx * cos + dz * sin;
    const across = dz * cos - dx * sin;
    for (let i = 0; i < count; i++) {
        const direction = DIRECTIONS[LOOKED[i]];
        // How far along the line it goes into the box and comes out of it, one pair of sides at a time
        const byLength = 1 / (direction[0] * cos + direction[2] * sin);
        const toMiddle = -along * byLength;
        const half = Math.abs(halfLength * byLength);
        let enter = toMiddle - half;
        let leave = toMiddle + half;
        if (leave < 0 || enter > NEAREST[i]) continue;
        const byWidth = 1 / (direction[2] * cos - direction[0] * sin);
        const toMiddleAcross = -across * byWidth;
        const halfAcross = Math.abs(halfWidth * byWidth);
        enter = Math.max(enter, toMiddleAcross - halfAcross);
        leave = Math.min(leave, toMiddleAcross + halfAcross);
        if (leave < 0 || enter > leave || enter > NEAREST[i]) continue;
        const byHeight = 1 / direction[1];
        const toFoot = (minY - y) * byHeight;
        const toTop = (maxY - y) * byHeight;
        enter = Math.max(enter, Math.min(toFoot, toTop));
        leave = Math.min(leave, Math.max(toFoot, toTop));
        if (leave >= 0 && enter <= leave && enter < NEAREST[i]) NEAREST[i] = Math.max(0, enter);
    }
}
