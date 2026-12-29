import type { Floor, FloorLook } from '../data';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns what the floor is made of under someone who stands at (`x`, `z`)
 * with their feet at `height`. Floors can be above one another, so it's the
 * one whose top is closest to their feet. Off every floor, it returns
 * undefined.
 */
export function findFloorLook(floors: readonly Floor[], x: number, z: number, height: number): FloorLook | undefined {
    let look: FloorLook | undefined;
    let smallestGap = FURTHEST_BELOW;
    for (let i = 0; i < floors.length; i++) {
        const floor = floors[i];
        if (x < floor.minX || x > floor.maxX || z < floor.minZ || z > floor.maxZ) continue;
        const gap = Math.abs(floor.maxY - height);
        if (gap > smallestGap) continue;
        smallestGap = gap;
        look = floor.look;
    }
    return look;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far a floor's top can be from someone's feet. A stair's tread is flat, but they climb the flight as a slope. */
const FURTHEST_BELOW = 0.3;
