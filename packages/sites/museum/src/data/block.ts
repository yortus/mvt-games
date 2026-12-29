import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a floor is made of, which decides how a footstep sounds on it. A pool is a dark floor, polished like still water. */
export type FloorLook = 'stone' | 'oak' | 'slate' | 'pool';

/** What a block is made of. A hidden block isn't drawn, and only keeps the visitor out. */
export type BlockLook = FloorLook | 'plaster' | 'green' | 'skirting' | 'trim' | 'timber' | 'dark' | 'night' | 'wine' | 'velvet' | 'steel' | 'glass' | 'hidden';

/** A box that the building is made of, such as a length of wall. */
export interface Block {
    readonly look: BlockLook;
    /** The rooms that the block belongs to. It shows while any of them does. */
    readonly rooms: readonly RoomId[];
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
    readonly minZ: number;
    readonly maxZ: number;
    /** How much higher the block's south edge is than its north edge, for a handrail that climbs with the stairs. 0 when it's absent. */
    readonly southRise?: number;
    /** Whether the visitor walks through the block, such as a stair's tread or a handrail beside a glass panel. */
    readonly isPassable?: boolean;
}

/** From where to where something reaches, along one axis. */
export type Extent = readonly [from: number, to: number];

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BlockOptions extends Pick<Block, 'look' | 'rooms' | 'southRise' | 'isPassable'> {
    readonly x: Extent;
    readonly y: Extent;
    readonly z: Extent;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a block from how far it reaches along x, y and z. */
export function createBlock({ x, y, z, ...rest }: BlockOptions): Block {
    return { ...rest, minX: x[0], maxX: x[1], minY: y[0], maxY: y[1], minZ: z[0], maxZ: z[1] };
}
