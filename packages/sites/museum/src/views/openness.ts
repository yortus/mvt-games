import type { Block } from '../data';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns how open the building is round a point on a surface, from 0 in a
 * tight corner to 1 in the open. It looks in a fixed set of directions, out
 * to `REACH` metres, for the blocks that would keep light off the point. A
 * nearer block counts for more.
 */
export function measureOpenness(
    blocks: readonly Block[],
    x: number, y: number, z: number,
    normalX: number, normalY: number, normalZ: number,
): number {
    let open = 0;
    let total = 0;
    for (const [directionX, directionY, directionZ] of DIRECTIONS) {
        // Light that arrives square on counts for more than light that grazes the surface
        const weight = directionX * normalX + directionY * normalY + directionZ * normalZ;
        if (weight <= 0.05) continue;
        let nearest = REACH;
        for (const block of blocks) nearest = Math.min(nearest, measureDistance(block, x, y, z, directionX, directionY, directionZ));
        open += (nearest / REACH) * weight;
        total += weight;
    }
    return open / total;
}

/** How far a point's surroundings matter to its openness, in metres. */
export const REACH = 3;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const DIRECTION_COUNT = 32;
/** Directions spread evenly round a sphere, along a spiral from its top to its bottom. */
const DIRECTIONS: readonly (readonly [number, number, number])[] = Array.from({ length: DIRECTION_COUNT }, (_, i) => {
    const y = 1 - (2 * i + 1) / DIRECTION_COUNT;
    const radius = Math.sqrt(1 - y * y);
    // Started part way round, so that no direction runs exactly along an axis
    const turn = 0.5 + i * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(turn) * radius, y, Math.sin(turn) * radius];
});

/** Returns how far along a direction a block is, or Infinity if the direction misses it. */
function measureDistance(
    block: Block, x: number, y: number, z: number, directionX: number, directionY: number, directionZ: number,
): number {
    const x1 = (block.minX - x) / directionX;
    const x2 = (block.maxX - x) / directionX;
    const y1 = (block.minY - y) / directionY;
    const y2 = (block.maxY - y) / directionY;
    const z1 = (block.minZ - z) / directionZ;
    const z2 = (block.maxZ - z) / directionZ;
    const enter = Math.max(Math.min(x1, x2), Math.min(y1, y2), Math.min(z1, z2));
    const leave = Math.min(Math.max(x1, x2), Math.max(y1, y2), Math.max(z1, z2));
    if (leave < 0 || enter > leave) return Infinity;
    return Math.max(0, enter);
}
