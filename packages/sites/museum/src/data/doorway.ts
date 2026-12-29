import { type Block, type BlockLook, createBlock, type Extent } from './block';
import type { FloorSpot, RoomId } from './room-plan';
import type { WallOpening } from './wall';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A doorway that leads to a gallery. It's the middle of its foot, on the face of its wall. */
export interface Doorway extends FloorSpot {
    /** The gallery's name, for the sign. */
    readonly gallery: string;
    /** The rooms that it's seen from. */
    readonly rooms: readonly RoomId[];
    /** The way it faces, out from its wall. */
    readonly facing: number;
    readonly width: number;
    readonly height: number;
    /** Whether its name is over it. */
    readonly hasNameOver: boolean;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export type DoorwayOptions = Pick<Doorway, 'gallery' | 'rooms' | 'x' | 'z' | 'facing'> & Partial<Doorway>;

/** Where a layer of paint goes: along the wall, up it, and across it, from its face out to the side that shows. */
export interface PaintOptions {
    readonly rooms: readonly RoomId[];
    readonly look: BlockLook;
    readonly along: Extent;
    readonly y: Extent;
    readonly z: Extent;
}

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/** Creates a doorway, on the ground floor and of the usual size unless the options say otherwise. */
export function createDoorway(options: DoorwayOptions): Doorway {
    return { floor: 0, width: 2.2, height: 2.6, hasNameOver: true, ...options };
}

/** Returns the hole that a doorway needs in its wall. It reaches down past the floor, to leave room for the floor that runs through it. */
export function createDoorwayOpening({ x, z, floor, facing, width, height }: Doorway): WallOpening {
    const middle = isWallAlongX(facing) ? x : z;
    return { along: [middle - width / 2, middle + width / 2], y: [floor - 0.3, floor + height] };
}

/** Creates a doorway's surround. */
export function createDoorwayBlocks({ x, z, floor, rooms, facing, width, height }: Doorway): Block[] {
    const half = width / 2;
    const top = floor + height;
    const isAlongX = isWallAlongX(facing);
    const isTowardHigh = facing === (isAlongX ? Math.PI / 2 : 0);
    return [
        createPart([-half - TRIM_WIDTH, -half], [floor, top + TRIM_WIDTH]),
        createPart([half, half + TRIM_WIDTH], [floor, top + TRIM_WIDTH]),
        createPart([-half, half], [top, top + TRIM_WIDTH]),
    ];

    /** Creates a block from how far it reaches across the doorway, and up it. It stands out from the wall's face. */
    function createPart(across: Extent, y: Extent): Block {
        const out: Extent = isTowardHigh ? [0, TRIM_DEPTH] : [-TRIM_DEPTH, 0];
        return createBlock({
            look: 'trim',
            rooms,
            x: isAlongX ? [x + across[0], x + across[1]] : [x + out[0], x + out[1]],
            y,
            z: isAlongX ? [z + out[0], z + out[1]] : [z + across[0], z + across[1]],
            isPassable: true,
        });
    }
}

/**
 * Creates a thin layer of paint round a doorway, on a wall that runs along
 * x. It's for a wall with a different colour on each side. It covers the
 * wall from one end of `along` to the other, but for the doorway.
 */
export function createPaintRoundDoorway(doorway: Doorway, { rooms, look, along, y, z }: PaintOptions): Block[] {
    const [west, east] = createDoorwayOpening(doorway).along;
    const createFace = (x: Extent, height: Extent): Block => createBlock({ look, rooms, x, y: height, z, isPassable: true });
    return [
        createFace([along[0], west], y),
        createFace([east, along[1]], y),
        createFace([west, east], [doorway.floor + doorway.height, y[1]]),
    ];
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const TRIM_WIDTH = 0.09;
const TRIM_DEPTH = 0.035;

/** Whether a doorway that faces this way is in a wall that runs along x. */
function isWallAlongX(facing: number): boolean {
    return Math.abs(Math.sin(facing)) > 0.5;
}
