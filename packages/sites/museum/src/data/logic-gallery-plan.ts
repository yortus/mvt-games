import { ANT, CLOTH, FOUR_COLOURS, LIFE, MARBLES, MAZE, SAND, SPIRALS, THREADS } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { createBench, createFloor, createPlantBlock } from './furniture';
import type { GalleryRoomPlan } from './gallery-room-plan';
import { LOGIC_GALLERY_DOORWAY } from './logic-corridor-plan';
import type { FloorSpot, RoomId } from './room-plan';
import { CEILING_THICKNESS, createCeiling, type Skylight } from './skylight';
import { createWall } from './wall';
import { hangOnWall } from './wall-spot';

// The Logic gallery is long, and stands over the front of the museum. The
// visitor comes in through its east wall, and sees the Game of Life from one
// end to the other, as wide as the wall it hangs on allows.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['logic-gallery'];
const FLOOR = FIRST_FLOOR;
const WEST_X = -10.2;
const EAST_X = 6.9;
const NORTH_Z = 13.6;
const SOUTH_Z = 24;
/** Where the corridor's wall, which is the rest of the north wall, stops. */
const CORRIDOR_WEST_X = -1.5;
const CEILING = FLOOR + 3.6;
const DOORWAY = { ...LOGIC_GALLERY_DOORWAY, rooms: ROOMS, x: EAST_X, facing: WEST };

const SKYLIGHTS: readonly Skylight[] = [-7.2, -3.5, 0.2, 3.9].flatMap((x) => (
    [16.2, 19.6].map((z): Skylight => ({ x: [x - 1.1, x + 1.1], z: [z - 1.1, z + 1.1] }))
));
const PLANTS: readonly FloorSpot[] = [NORTH_Z + 0.4, SOUTH_Z - 0.4].map((z) => ({ x: EAST_X - 0.4, z, floor: FLOOR }));

export const LOGIC_GALLERY_PLAN: GalleryRoomPlan = {
    room: {
        id: 'logic-gallery', minX: WEST_X - WALL_THICKNESS, maxX: EAST_X + 0.15, minY: FLOOR - 1, maxY: FLOOR + 4,
        minZ: NORTH_Z - 0.15, maxZ: SOUTH_Z + WALL_THICKNESS,
        visibleRooms: ['logic-gallery', 'logic-corridor'],
    },
    blocks: [
        ...createWalls(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z]),
        // The doorway's sill
        createSlab([EAST_X, EAST_X + WALL_THICKNESS], createDoorwayOpening(LOGIC_GALLERY_DOORWAY).along),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, skylights: SKYLIGHTS }),
        ...createDoorwayBlocks(DOORWAY),
        ...[-4.6, 1.4].flatMap((x) => createBench(ROOMS, { x, z: DOORWAY.z, floor: FLOOR }, 'x')),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR)],
    doorways: [],
    // They have no panels to go with, so they're low, where they don't light a spot on the ceiling
    lamps: [-7.5, -1.65, 4.2].map((x) => ({ x, y: FLOOR + 1.9, z: DOORWAY.z, intensity: 7, range: 9 })),
    ceilingPanels: [],
    plants: PLANTS,
    // Clockwise from the doorway, as a visitor would go round who starts on the left
    artworks: [
        ...hangOnWall({
            spots: [{ artwork: MAZE, fromLeft: 2.5 }, { artwork: SAND, fromLeft: 6.5 }, { artwork: THREADS, fromLeft: 10.5 }, { artwork: MARBLES, fromLeft: 14.5 }],
            leftEnd: { x: EAST_X, z: SOUTH_Z }, facing: NORTH, floor: FLOOR, ceiling: CEILING,
        }),
        ...hangOnWall({
            spots: [{ artwork: LIFE, fromLeft: 4.8, pictureHeight: 2.3, middleHeight: 1.72 }],
            leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, floor: FLOOR, ceiling: CEILING,
        }),
        ...hangOnWall({
            spots: [{ artwork: ANT, fromLeft: 2.4 }, { artwork: CLOTH, fromLeft: 6.4 }, { artwork: SPIRALS, fromLeft: 10.4 }, { artwork: FOUR_COLOURS, fromLeft: 14.3 }],
            leftEnd: { x: WEST_X, z: NORTH_Z }, facing: SOUTH, floor: FLOOR, ceiling: CEILING,
        }),
    ],
    arrival: { x: EAST_X - 1.2, z: DOORWAY.z, floor: FLOOR, heading: WEST },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSlab(x: Extent, z: Extent): Block {
    return createBlock({ look: 'oak', rooms: ROOMS, x, y: [FLOOR - 0.3, FLOOR], z, isPassable: true });
}

function createWalls(): Block[] {
    const y: Extent = [FLOOR, CEILING + CEILING_THICKNESS];
    const [doorwayNorth, doorwaySouth] = createDoorwayOpening(LOGIC_GALLERY_DOORWAY).along;
    return [
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [NORTH_Z - WALL_THICKNESS, SOUTH_Z + WALL_THICKNESS], lowSide: WEST_X - WALL_THICKNESS, y,
            skirtings: [{ side: 'high', floor: FLOOR, along: [NORTH_Z, SOUTH_Z] }],
        }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X + WALL_THICKNESS], lowSide: SOUTH_Z, y, skirtings: [{ side: 'low', floor: FLOOR, along: [WEST_X, EAST_X] }] }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [WEST_X, CORRIDOR_WEST_X], lowSide: NORTH_Z - WALL_THICKNESS, y,
            // The corridor's own walls are the rest of the north wall, and the east wall. The skirting runs on along them
            skirtings: [{ side: 'high', floor: FLOOR, along: [WEST_X, EAST_X] }],
        }),
        ...[[NORTH_Z, doorwayNorth], [doorwaySouth, SOUTH_Z]].map(([from, to]) => createBlock({
            look: 'skirting', rooms: ROOMS, x: [EAST_X - 0.015, EAST_X], y: [FLOOR, FLOOR + 0.12], z: [from, to], isPassable: true,
        })),
    ];
}
