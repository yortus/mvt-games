import { type FloorPoint, toFrame, type WalkingSurface } from '../data';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the height of the surface that someone at `height` stands on at
 * (`x`, `z`). Surfaces can be above one another, such as a balcony over a
 * hall, or a landing over a doorway. The one that counts is the one closest
 * to `height`, so a visitor who walks along keeps to their own floor, and
 * climbs or descends only along a flight of stairs. Off every surface, it
 * returns `height`.
 */
export function findSurfaceHeight(surfaces: readonly WalkingSurface[], x: number, z: number, height: number): number {
    let closest = height;
    let smallestGap = Infinity;
    for (let i = 0; i < surfaces.length; i++) {
        const { frame, minX, maxX, minZ, maxZ, height: low, eastRise = 0, southRise = 0 } = surfaces[i];
        const at = toFrame(frame, x, z, scratch);
        if (at.x < minX || at.x > maxX || at.z < minZ || at.z > maxZ) continue;
        const here = low + (eastRise * (at.x - minX)) / (maxX - minX) + (southRise * (at.z - minZ)) / (maxZ - minZ);
        const gap = Math.abs(here - height);
        if (gap < smallestGap) {
            smallestGap = gap;
            closest = here;
        }
    }
    return closest;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const scratch: FloorPoint = { x: 0, z: 0 };
