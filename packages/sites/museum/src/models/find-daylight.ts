import type { Room } from '../data';

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Returns how much daylight there is at (`x`, `z`) in a room, from 0 to 1. On
 * the way to a dark gallery, it goes from 1 where the room's fade begins to
 * 0 where it ends.
 */
export function findDaylight({ fade, isDark = false }: Pick<Room, 'fade' | 'isDark'>, x: number, z: number): number {
    if (isDark) return 0;
    if (fade === undefined) return 1;
    // A corridor that turns one corner is walked along x and then along z
    const walked = Math.abs(x - fade.x) + Math.abs(z - fade.z);
    return Math.max(0, Math.min(1, 1 - walked / fade.length));
}
