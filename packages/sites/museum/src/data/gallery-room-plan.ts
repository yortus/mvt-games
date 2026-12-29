import type { VisitorPlace } from '../artworks';
import { type Block, type BlockLook, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening, createPaintRoundDoorway, type Doorway } from './doorway';
import { createBench, createFloor, createPlantBlock } from './furniture';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { CEILING_THICKNESS, createCeiling, type Skylight } from './skylight';
import { createWall } from './wall';
import { hangOnWall, type WallSpot } from './wall-spot';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

export interface GalleryRoomPlan extends RoomPlan {
    /** Where the map takes the visitor: just inside, facing the wall opposite. */
    readonly arrival: VisitorPlace;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface GalleryRoomPlanOptions {
    readonly id: RoomId;
    /** Its doorway, in the end wall of its corridor, which is north of it. */
    readonly doorway: Doorway;
    readonly visibleRooms: readonly RoomId[];
    readonly eastWall: readonly WallSpot[];
    readonly southWall: readonly WallSpot[];
    readonly westWall: readonly WallSpot[];
    /** What the walls are painted with. Defaults to white plaster. */
    readonly wallLook?: BlockLook;
    /** Whether its pictures have gilt frames. Defaults to false. */
    readonly hasGiltFrames?: boolean;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Plans a gallery, 12 m by 14 m, south of its doorway and on the same floor.
 * Artworks hang on every wall but the one with the doorway. Panels in the
 * ceiling light a gallery on the ground floor, and skylights light one
 * upstairs.
 */
export function createGalleryRoomPlan(options: GalleryRoomPlanOptions): GalleryRoomPlan {
    const { id, doorway, visibleRooms, eastWall, southWall, westWall, wallLook = 'plaster', hasGiltFrames = false } = options;
    const rooms: readonly RoomId[] = [id];
    const middleX = doorway.x;
    const { floor } = doorway;
    const isUpstairs = floor === FIRST_FLOOR;
    const ceiling = floor + CEILING;
    const westX = middleX - WIDTH / 2;
    const eastX = middleX + WIDTH / 2;
    const northZ = doorway.z + WALL_THICKNESS;
    const southZ = northZ + LENGTH;
    const plants: readonly FloorSpot[] = [westX + 0.4, eastX - 0.4].map((x) => ({ x, z: northZ + 0.4, floor }));
    const lampZs = [northZ + 3.1, northZ + 7, northZ + 10.9];
    const panelXs = [middleX - 2.8, middleX + 2.8];
    // The sun comes in from the north. These are far enough from the south wall for it to stop short of the pictures there
    const skylights: readonly Skylight[] = isUpstairs
        ? panelXs.flatMap((x) => [2.5, 5.9, 9.3].map((z): Skylight => ({ x: [x - 1.1, x + 1.1], z: [northZ + z - 1.1, northZ + z + 1.1] })))
        : [];

    return {
        room: {
            id, minX: westX - WALL_THICKNESS, maxX: eastX + WALL_THICKNESS, minY: floor - 1, maxY: floor + 4, minZ: northZ - 0.15, maxZ: southZ + WALL_THICKNESS, visibleRooms,
        },
        blocks: [
            ...createWalls(),
            createSlab([westX, eastX], [northZ, southZ]),
            // The doorway's sill
            createSlab(createDoorwayOpening(doorway).along, [doorway.z, northZ]),
            ...createCeiling({ rooms, x: [westX, eastX], z: [northZ, southZ], ceiling, skylights }),
            // The same doorway, from this side
            ...createDoorwayBlocks({ ...doorway, rooms, z: northZ, facing: SOUTH }),
            ...createBench(rooms, { x: middleX, z: northZ + 5.5, floor }, 'x'),
            ...createBench(rooms, { x: middleX, z: northZ + 9.1, floor }, 'x'),
            ...plants.map((spot) => createPlantBlock(rooms, spot)),
        ],
        walkingSurfaces: [createFloor([westX, eastX], [northZ, southZ], floor)],
        doorways: [],
        // Upstairs, the lamps have no panels to go with, so they're lower, where they don't light a spot on the ceiling
        lamps: lampZs.map((z) => (isUpstairs ? { x: middleX, y: floor + 1.9, z, intensity: 6, range: 9 } : { x: middleX, y: floor + 2.9, z, intensity: 9, range: 9 })),
        ceilingPanels: isUpstairs ? [] : panelXs.flatMap((x) => lampZs.map((z) => ({ x, z, ceiling, sizeX: 0.6, sizeZ: 2.4 }))),
        plants,
        // Clockwise from the doorway, as a visitor would go round who starts on the left
        artworks: [
            ...hangOnWall({ spots: eastWall, leftEnd: { x: eastX, z: northZ }, facing: WEST, floor, ceiling, hasGiltFrames }),
            ...hangOnWall({ spots: southWall, leftEnd: { x: eastX, z: southZ }, facing: NORTH, floor, ceiling, hasGiltFrames }),
            ...hangOnWall({ spots: westWall, leftEnd: { x: westX, z: southZ }, facing: EAST, floor, ceiling, hasGiltFrames }),
        ],
        arrival: { x: middleX, z: northZ + 1.2, floor, heading: SOUTH },
    };

    function createSlab(x: Extent, z: Extent): Block {
        return createBlock({ look: 'oak', rooms, x, y: [floor - 0.3, floor], z, isPassable: true });
    }

    function createWalls(): Block[] {
        const y: Extent = [floor, ceiling + CEILING_THICKNESS];
        const side: Extent = [northZ, southZ + WALL_THICKNESS];
        const [doorwayWest, doorwayEast] = createDoorwayOpening(doorway).along;
        return [
            ...createWall({ rooms, axis: 'z', along: side, lowSide: westX - WALL_THICKNESS, y, look: wallLook, skirtings: [{ side: 'high', floor }] }),
            ...createWall({ rooms, axis: 'z', along: side, lowSide: eastX, y, look: wallLook, skirtings: [{ side: 'low', floor }] }),
            ...createWall({ rooms, axis: 'x', along: [westX, eastX], lowSide: southZ, y, look: wallLook, skirtings: [{ side: 'low', floor }] }),
            // On either side of the corridor, whose own end wall is the middle of this one. The skirting runs on to the doorway
            ...createWall({
                rooms, axis: 'x', along: [westX, middleX - CORRIDOR_WIDTH / 2], lowSide: doorway.z, y, look: wallLook,
                skirtings: [{ side: 'high', floor, along: [westX, doorwayWest] }],
            }),
            ...createWall({
                rooms, axis: 'x', along: [middleX + CORRIDOR_WIDTH / 2, eastX], lowSide: doorway.z, y, look: wallLook,
                skirtings: [{ side: 'high', floor, along: [doorwayEast, eastX] }],
            }),
            // The corridor's end wall is white, and so are the ends of its side walls. So they're painted on this side as the other walls are
            ...(wallLook === 'plaster'
                ? []
                : createPaintRoundDoorway(doorway, {
                        rooms,
                        look: wallLook,
                        along: [middleX - CORRIDOR_WIDTH / 2 - WALL_THICKNESS, middleX + CORRIDOR_WIDTH / 2 + WALL_THICKNESS],
                        y: [floor, ceiling],
                        z: [northZ, northZ + 0.01],
                    })),
        ];
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const WIDTH = 12;
const LENGTH = 14;
const CEILING = 3.6;
/** How wide the corridor is that ends at the doorway. */
const CORRIDOR_WIDTH = 3;
