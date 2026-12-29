import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, WALL_THICKNESS } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createBench, createFloor, createPlantBlock, createPlinth } from './furniture';
import type { FloorSpot, RoomId, RoomPlan, WallText } from './room-plan';
import { CEILING_THICKNESS, createCeiling, type Skylight } from './skylight';
import { createWall, type WallOpening } from './wall';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface CornerCorridorPlan extends RoomPlan {
    /** The gallery's own doorway, at the end. */
    readonly galleryDoorway: Doorway;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface CornerCorridorPlanOptions {
    readonly id: RoomId;
    readonly galleryId: RoomId;
    /** The gallery's name, for the sign over its doorway. */
    readonly gallery: string;
    /** Which side of the atrium it's on, `EAST` or `WEST`. */
    readonly side: number;
    /** The atrium's doorway into it. */
    readonly atriumDoorway: Doorway;
    readonly visibleRooms: readonly RoomId[];
    /** The sculpture on the way, and the one in the corner, where the corridor turns. */
    readonly sculptureSpots: readonly FloorSpot[];
    /** The words on the wall, on the way. */
    readonly wallText: Pick<WallText, 'title' | 'text'>;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Plans a corridor that runs west or east from the atrium, along the
 * garden, and then turns south. The turn hides the gallery's doorway until
 * the visitor reaches it. It's on the same floor as the atrium's doorway.
 * Tall windows light one on the ground floor, and skylights light one
 * upstairs, where only the end wall has windows.
 */
export function createCornerCorridorPlan(options: CornerCorridorPlanOptions): CornerCorridorPlan {
    const { id, galleryId, gallery, side, atriumDoorway, visibleRooms, sculptureSpots, wallText } = options;
    const rooms: readonly RoomId[] = [id];
    const { floor } = atriumDoorway;
    const isUpstairs = floor === FIRST_FLOOR;
    const ceiling = floor + CEILING;
    const top = ceiling + CEILING_THICKNESS;
    const slabY: Extent = [floor - 0.3, floor];
    const windowY: Extent = [floor + 0.6, floor + 2.9];
    const galleryDoorway = createDoorway({
        gallery, rooms, x: placeX((FAR + TURN) / 2), z: SOUTH_Z, floor, facing: NORTH, width: 1.8,
    });
    const plants: readonly FloorSpot[] = [{ x: placeX(8.75), z: 0.95, floor }, { x: placeX(17.95), z: 6.35, floor }];
    const outs = [16.4, 14.1, 11.8, 9.5];
    const northWindows: readonly WallOpening[] = isUpstairs ? [] : outs.map((out) => ({ along: spanX(out + 0.75, out - 0.75), y: windowY }));
    const endWindows: readonly WallOpening[] = [5.2, 7.5].map((z) => ({ along: [z - 0.75, z + 0.75], y: windowY }));
    const skylights: readonly Skylight[] = isUpstairs ? outs.map((out) => ({ x: spanX(out + 0.7, out - 0.7), z: [NORTH_Z + 0.35, NORTH_Z + 1.75] })) : [];
    // Into the atrium's wall a little on one side, and through its own on the other
    const [minX, maxX] = spanX(FAR + WALL_THICKNESS, NEAR - 0.15);

    return {
        room: { id, minX, maxX, minY: floor - 1, maxY: floor + 4, minZ: NORTH_Z - WALL_THICKNESS, maxZ: SOUTH_Z + WALL_THICKNESS, visibleRooms },
        blocks: [
            ...createWalls(),
            ...createWindowBars(),
            // The floor reaches through the doorway from the atrium
            createSlab(spanX(FAR, NEAR), [NORTH_Z, TURN_Z]),
            createSlab(spanX(FAR, TURN), [TURN_Z, SOUTH_Z]),
            createSlab(spanX(NEAR, NEAR - WALL_THICKNESS), createDoorwayOpening(atriumDoorway).along),
            ...createCeiling({ rooms, x: spanX(FAR, NEAR), z: [NORTH_Z, TURN_Z], ceiling, skylights }),
            ...createCeiling({ rooms, x: spanX(FAR, TURN), z: [TURN_Z, SOUTH_Z], ceiling }),
            ...createDoorwayBlocks(galleryDoorway),
            ...sculptureSpots.map((spot) => createPlinth(rooms, spot)),
            // Between two windows, facing the words on the wall
            ...createBench(rooms, { x: placeX(10.65), z: 0.85, floor }, 'x'),
            ...plants.map((spot) => createPlantBlock(rooms, spot)),
        ],
        walkingSurfaces: [
            createFloor(spanX(FAR, NEAR - WALL_THICKNESS), [NORTH_Z, TURN_Z], floor),
            // Through the doorway into the gallery
            createFloor(spanX(FAR, TURN), [TURN_Z, SOUTH_Z + WALL_THICKNESS], floor),
        ],
        doorways: [galleryDoorway],
        lamps: [{ x: placeX(16.6), y: floor + 2.7, z: 8, intensity: 5, range: 6 }, { x: placeX(10.9), y: floor + 2.8, z: 1.9, intensity: 4, range: 5 }],
        ceilingPanels: [{ x: galleryDoorway.x, z: 7.4, ceiling, sizeX: 0.5, sizeZ: 1.8 }],
        plants,
        artworks: [],
        wallTexts: [{ ...wallText, x: placeX(10.9), y: floor + 1.62, z: TURN_Z, facing: NORTH, width: 1.5 }],
        galleryDoorway,
    };

    /** Returns the x that's `out` metres from the middle of the atrium, on the corridor's side of it. */
    function placeX(out: number): number {
        return side === EAST ? out : -out;
    }

    /** Returns what lies between two distances out from the middle of the atrium, from west to east. */
    function spanX(far: number, near: number): Extent {
        return side === EAST ? [near, far] : [-far, -near];
    }

    function createSlab(x: Extent, z: Extent): Block {
        return createBlock({ look: 'oak', rooms, x, y: slabY, z, isPassable: true });
    }

    function createWalls(): Block[] {
        const y: Extent = [floor, top];
        // The side of a wall that faces the way the corridor runs, and the side that faces back to the atrium
        const [onward, back] = side === EAST ? ['high', 'low'] as const : ['low', 'high'] as const;
        return [
            ...createWall({
                rooms, axis: 'x', along: spanX(FAR, NEAR), lowSide: NORTH_Z - WALL_THICKNESS, y, openings: northWindows, skirtings: [{ side: 'high', floor }],
            }),
            // The end wall
            ...createWall({
                rooms, axis: 'z', along: [NORTH_Z - WALL_THICKNESS, SOUTH_Z + WALL_THICKNESS], lowSide: spanX(FAR + WALL_THICKNESS, FAR)[0], y, openings: endWindows,
                skirtings: [{ side: back, floor, along: [NORTH_Z, SOUTH_Z] }],
            }),
            ...createWall({ rooms, axis: 'x', along: spanX(TURN, NEAR), lowSide: TURN_Z, y, skirtings: [{ side: 'low', floor }] }),
            ...createWall({
                rooms, axis: 'z', along: [TURN_Z + WALL_THICKNESS, SOUTH_Z + WALL_THICKNESS], lowSide: spanX(TURN, TURN - WALL_THICKNESS)[0], y,
                skirtings: [{ side: onward, floor, along: [TURN_Z, SOUTH_Z] }],
            }),
            ...createWall({
                rooms: [id, galleryId], axis: 'x', along: spanX(FAR, TURN), lowSide: SOUTH_Z, y, openings: [createDoorwayOpening(galleryDoorway)],
                skirtings: [{ side: 'low', floor }],
            }),
        ];
    }

    function createWindowBars(): Block[] {
        const north: Extent = [NORTH_Z - 0.17, NORTH_Z - 0.12];
        const end = spanX(FAR + 0.17, FAR + 0.12);
        const middle = ([from, to]: Extent): Extent => [(from + to) / 2 - 0.025, (from + to) / 2 + 0.025];
        const crossbar: Extent = [floor + 2.1, floor + 2.15];
        const createBar = (x: Extent, y: Extent, z: Extent): Block => createBlock({ look: 'steel', rooms, x, y, z });
        return [
            ...northWindows.flatMap(({ along }) => [createBar(middle(along), windowY, north), createBar(along, crossbar, north)]),
            ...endWindows.flatMap(({ along }) => [createBar(end, windowY, middle(along)), createBar(end, crossbar, along)]),
        ];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far from the middle of the atrium the corridor starts and ends, and where the wall is that it turns round. */
const NEAR = 8.3;
const FAR = 18.3;
const TURN = 15.3;
const NORTH_Z = 0.5;
/** The south wall of the part along the garden. */
const TURN_Z = 3.5;
const SOUTH_Z = 9.4;
const CEILING = 3.4;
