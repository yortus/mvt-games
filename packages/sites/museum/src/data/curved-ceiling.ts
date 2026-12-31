import type { BlockLook, Extent } from './block';
import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A curved ceiling. */
export type CurvedCeiling = Dome | Vault;

/** A hole in a curved ceiling, by how much of the way it reaches. */
export interface CeilingOpening {
    /** For a dome, how far round it, from 0 to 1, clockwise from the east. For a vault, how far along it, in metres. */
    readonly along: Extent;
    /** For a dome, how far up it, from its foot at 0 to its top at 1. For a vault, how far over it, from its west side at 0 to its east side at 1. */
    readonly up: Extent;
}

interface CurvedCeilingParts {
    readonly rooms: readonly RoomId[];
    readonly look: BlockLook;
    /** The height that it rises from, and how far it rises. A reflection in a floor goes down instead, for less than 0. */
    readonly base: number;
    readonly rise: number;
    readonly openings?: readonly CeilingOpening[];
}

/** A round ceiling, or one with flat sides that lean in, like a tent. */
export interface Dome extends CurvedCeilingParts {
    readonly kind: 'dome';
    /** Its middle. */
    readonly x: number;
    readonly z: number;
    /** How far out its foot is from its middle. */
    readonly radius: number;
    /** How far out its foot is to the north and the south, for an oval one. The same as to the east and the west, when it's absent. */
    readonly northRadius?: number;
    /** The radius of the hole at its top. 0 closes it. */
    readonly holeRadius: number;
    /** How many flat sides it has, for one that isn't round. Its radius is then measured to its corners. */
    readonly sides?: number;
    /** The angle of its first corner, when it has sides. */
    readonly turn?: number;
}

/** A ceiling in the shape of half a barrel, that runs from north to south. */
export interface Vault extends CurvedCeilingParts {
    readonly kind: 'vault';
    readonly x: Extent;
    readonly z: Extent;
}

/** A thin bar that follows a line, such as an arch that holds up a glass roof. */
export interface Rib {
    readonly rooms: readonly RoomId[];
    readonly points: readonly (readonly [x: number, y: number, z: number])[];
    readonly radius: number;
}
