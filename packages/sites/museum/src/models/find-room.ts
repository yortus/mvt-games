import { isOver, type RoomPlan } from '../data';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns the plan of the room whose floor is under someone who stands at
 * (`x`, `z`) with their feet at `height`. In a doorway, where the floors of
 * two rooms overlap, it's the first of them. Off every floor, it returns
 * undefined.
 */
export function findRoom(plans: readonly RoomPlan[], x: number, z: number, height: number): RoomPlan | undefined {
    for (let i = 0; i < plans.length; i++) {
        const { walkingSurfaces } = plans[i];
        for (let j = 0; j < walkingSurfaces.length; j++) {
            const surface = walkingSurfaces[j];
            const { eastRise = 0, southRise = 0 } = surface;
            const low = surface.height + Math.min(0, eastRise) + Math.min(0, southRise);
            const high = surface.height + Math.max(0, eastRise) + Math.max(0, southRise);
            if (height > low - MARGIN && height < high + MARGIN && isOver(surface, x, z)) return plans[i];
        }
    }
    return undefined;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far from a floor someone's feet can be, and still be on it. */
const MARGIN = 0.01;
