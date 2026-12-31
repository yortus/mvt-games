import type { Frame } from './frame';
import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a floor is made of, which decides how a footstep sounds on it. A pool is a dark floor, polished like still water. */
export type FloorLook = 'stone' | 'oak' | 'slate' | 'pool' | 'pane';

/** What a block is made of. A hidden block isn't drawn, and only keeps the visitor out. One that glows is a light in a ceiling, and a neon one is a line of dim blue light. */
export type BlockLook = FloorLook | 'glow' | 'neon' | 'soil' | 'plaster' | 'green' | 'skirting' | 'trim' | 'timber' | 'dark' | 'night' | 'wine' | 'petrol' | 'terracotta' | 'ochre' | 'velvet' | 'steel' | 'glass' | 'hidden';

/**
 * A box that the building is made of, such as a length of wall. With a frame,
 * it's planned on the frame's axes, so it can be turned, or bent round a
 * circle.
 */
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
    /** How much higher its east edge is than its west edge, or for a bent block, the end of the bend than the start. 0 when it's absent. */
    readonly eastRise?: number;
    /** The axes that it's planned on. The museum's own, when it's absent. */
    readonly frame?: Frame;
    /** Whether the visitor walks through the block, such as a stair's tread or a handrail beside a glass panel. */
    readonly isPassable?: boolean;
}

/** From where to where something reaches, along one axis. */
export type Extent = readonly [from: number, to: number];

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface BlockOptions extends Pick<Block, 'look' | 'rooms' | 'southRise' | 'eastRise' | 'frame' | 'isPassable'> {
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
