import { type Block, type BlockLook, createBlock, type Extent, type FloorLook } from './block';
import { WALL_THICKNESS } from './constants';
import type { Frame } from './frame';
import { createFloor, createSlab } from './furniture';
import type { RoomId, WalkingSurface } from './room-plan';
import { CEILING_THICKNESS, createCeiling, type Skylight } from './skylight';
import { createWall, type WallOpening } from './wall';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a passage is built from, for its room's plan. */
export interface Passage {
    readonly blocks: readonly Block[];
    readonly walkingSurfaces: readonly WalkingSurface[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/**
 * A length of passage, straight or curved. Its frame's x axis runs along one
 * side of it, which is the near side here, and the outer side of a curve.
 * The frame's z axis runs across it to the far side.
 */
export interface PassagePart {
    readonly frame: Frame;
    readonly length: number;
    /** The windows and doorways in each side. */
    readonly nearOpenings?: readonly WallOpening[];
    readonly farOpenings?: readonly WallOpening[];
    readonly skylights?: readonly Skylight[];
    /** How far along it a line of light runs in the ceiling, if there is one, and how far across it. */
    readonly light?: { readonly along: Extent; readonly across: Extent };
}

export interface PassageOptions {
    readonly rooms: readonly RoomId[];
    readonly parts: readonly PassagePart[];
    readonly width: number;
    readonly floor: number;
    /** The height of its ceiling. */
    readonly ceiling: number;
    /** What it's made of. Defaults to an oak floor, and white plaster. */
    readonly floorLook?: FloorLook;
    readonly wallLook?: BlockLook;
    readonly ceilingLook?: BlockLook;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates the floor, the ceiling and both walls of a passage, one part after another. Its ends are open. */
export function createPassage({ rooms, parts, width, floor, ceiling, floorLook = 'oak', wallLook = 'plaster', ceilingLook = wallLook }: PassageOptions): Passage {
    const y: Extent = [floor, ceiling + CEILING_THICKNESS];
    const hasSkirting = wallLook === 'plaster';
    const blocks: Block[] = [];
    const walkingSurfaces: WalkingSurface[] = [];
    for (const { frame, length, nearOpenings = [], farOpenings = [], skylights, light } of parts) {
        const along: Extent = [0, length];
        const across: Extent = [0, width];
        blocks.push(
            createSlab(floorLook, rooms, along, across, floor, frame),
            ...createCeiling({ rooms, frame, x: along, z: across, ceiling, skylights, look: ceilingLook }),
            ...createWall({
                rooms, frame, axis: 'x', along, lowSide: -WALL_THICKNESS, y, openings: nearOpenings, look: wallLook, skirtings: hasSkirting ? [{ side: 'high', floor }] : [],
            }),
            ...createWall({ rooms, frame, axis: 'x', along, lowSide: width, y, openings: farOpenings, look: wallLook, skirtings: hasSkirting ? [{ side: 'low', floor }] : [] }),
            ...createWindowBars(rooms, nearOpenings, -WALL_THICKNESS / 2, frame),
            ...createWindowBars(rooms, farOpenings, width + WALL_THICKNESS / 2, frame),
        );
        if (light !== undefined) blocks.push(createBlock({ look: 'glow', rooms, frame, x: light.along, y: [ceiling - 0.015, ceiling], z: light.across, isPassable: true }));
        walkingSurfaces.push(createFloor(along, across, floor, frame));
    }
    return { blocks, walkingSurfaces };
}

/** Creates two crossed bars in the middle of each window along x. An opening that reaches the floor is a doorway, and has none. */
export function createWindowBars(rooms: readonly RoomId[], openings: readonly WallOpening[], z: number, frame?: Frame): Block[] {
    return openings.filter(({ y }) => y[1] - y[0] > 1 && y[0] % 5 > 0.2 && y[0] % 5 < 4.5).flatMap(({ along, y }) => {
        const middle = (along[0] + along[1]) / 2;
        const across: Extent = [z - 0.025, z + 0.025];
        const crossbar = y[0] + (y[1] - y[0]) * 0.66;
        return [
            createBlock({ look: 'steel', rooms, frame, x: [middle - 0.025, middle + 0.025], y, z: across }),
            createBlock({ look: 'steel', rooms, frame, x: along, y: [crossbar, crossbar + 0.05], z: across }),
        ];
    });
}
