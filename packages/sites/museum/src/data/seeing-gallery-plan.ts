import {
    BLOCK_PORTRAIT, CAFE_WALL, FOOTSTEPS, MOIRE, MUNKER, SAME_GREY, STRETCHED_EYE, STRETCHED_EYE_VIEWPOINT, WALKING_DOTS, WINDMILL,
} from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, LOWER_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { createBench, createFloor, createPlantBlock } from './furniture';
import type { GalleryRoomPlan } from './gallery-room-plan';
import type { FloorSpot, RoomId } from './room-plan';
import { SEEING_GALLERY_DOORWAY } from './seeing-corridor-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';
import { hangOnWall } from './wall-spot';

// The Seeing gallery is below the ground, under the entrance hall and the
// atrium. It's long, so that the visitor first sees the picture on its far
// wall from the other end, where it looks like something else.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['seeing-gallery'];
const FLOOR = LOWER_FLOOR;
const WEST_X = -10;
const EAST_X = 6;
const NORTH_Z = 4.9;
const SOUTH_Z = 15.1;
const CEILING = FLOOR + 3.6;
const DOORWAY = { ...SEEING_GALLERY_DOORWAY, rooms: ROOMS, x: EAST_X, facing: WEST };
const PLACE = { floor: FLOOR, ceiling: CEILING };
/** The stretched eye, on the south wall, and how tall it is. */
const EYE_FROM_LEFT = 5.35;
const EYE_HEIGHT = 1.2;

const LAMP_XS = [-7, -2, 3];
const PLANTS: readonly FloorSpot[] = [NORTH_Z + 0.4, SOUTH_Z - 0.4].map((z) => ({ x: WEST_X + 0.4, z, floor: FLOOR }));

export const SEEING_GALLERY_PLAN: GalleryRoomPlan = {
    room: {
        id: 'seeing-gallery', minX: WEST_X - WALL_THICKNESS, maxX: EAST_X + 0.15, minY: FLOOR - 1, maxY: FLOOR + 3.9,
        minZ: NORTH_Z - WALL_THICKNESS, maxZ: SOUTH_Z + WALL_THICKNESS,
        visibleRooms: ['seeing-gallery', 'seeing-corridor'],
    },
    blocks: [
        ...createWalls(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z]),
        // The doorway's sill
        createSlab([EAST_X, EAST_X + WALL_THICKNESS], createDoorwayOpening(SEEING_GALLERY_DOORWAY).along),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING }),
        ...createDoorwayBlocks(DOORWAY),
        ...[-4.6, 0.9].flatMap((x) => createBench(ROOMS, { x, z: DOORWAY.z, floor: FLOOR }, 'x')),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR)],
    doorways: [],
    lamps: LAMP_XS.map((x) => ({ x, y: FLOOR + 2.9, z: DOORWAY.z, intensity: 9, range: 9 })),
    ceilingPanels: LAMP_XS.flatMap((x) => [DOORWAY.z - 2.4, DOORWAY.z + 2.4].map((z) => ({ x, z, ceiling: CEILING, sizeX: 2.4, sizeZ: 0.6 }))),
    plants: PLANTS,
    // Clockwise from the doorway, as a visitor would go round who starts on the left
    artworks: [
        ...hangOnWall({ spots: [{ artwork: SAME_GREY, fromLeft: 1.75 }], leftEnd: { x: EAST_X, z: DOORWAY.z + 0.9 }, facing: WEST, ...PLACE }),
        ...hangOnWall({
            spots: [{ artwork: STRETCHED_EYE, fromLeft: EYE_FROM_LEFT, pictureHeight: EYE_HEIGHT }, { artwork: CAFE_WALL, fromLeft: 10.2 }, { artwork: MOIRE, fromLeft: 13.5 }],
            leftEnd: { x: EAST_X, z: SOUTH_Z }, facing: NORTH, ...PLACE,
        }),
        // Big, and across from the doorway, since it changes on the way there
        ...hangOnWall({ spots: [{ artwork: BLOCK_PORTRAIT, fromLeft: 4.7, pictureHeight: 2.1, middleHeight: 1.65 }], leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, ...PLACE }),
        ...hangOnWall({
            spots: [{ artwork: WALKING_DOTS, fromLeft: 2.4 }, { artwork: WINDMILL, fromLeft: 6 }, { artwork: MUNKER, fromLeft: 9.6 }, { artwork: FOOTSTEPS, fromLeft: 13 }],
            leftEnd: { x: WEST_X, z: NORTH_Z }, facing: SOUTH, ...PLACE,
        }),
    ],
    viewpoints: [{
        x: EAST_X - EYE_FROM_LEFT + STRETCHED_EYE_VIEWPOINT.left * EYE_HEIGHT, z: SOUTH_Z - STRETCHED_EYE_VIEWPOINT.out * EYE_HEIGHT, floor: FLOOR,
        heading: Math.atan2(STRETCHED_EYE_VIEWPOINT.out, -STRETCHED_EYE_VIEWPOINT.left),
    }],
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
    const [doorwayNorth, doorwaySouth] = createDoorwayOpening(SEEING_GALLERY_DOORWAY).along;
    return [
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [NORTH_Z - WALL_THICKNESS, SOUTH_Z + WALL_THICKNESS], lowSide: WEST_X - WALL_THICKNESS, y,
            skirtings: [{ side: 'high', floor: FLOOR, along: [NORTH_Z, SOUTH_Z] }],
        }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X], lowSide: NORTH_Z - WALL_THICKNESS, y, skirtings: [{ side: 'high', floor: FLOOR }] }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X], lowSide: SOUTH_Z, y, skirtings: [{ side: 'low', floor: FLOOR }] }),
        // The corridor's own wall is the east wall
        ...[[NORTH_Z, doorwayNorth], [doorwaySouth, SOUTH_Z]].map(([from, to]) => createBlock({
            look: 'skirting', rooms: ROOMS, x: [EAST_X - 0.015, EAST_X], y: [FLOOR, FLOOR + 0.12], z: [from, to], isPassable: true,
        })),
    ];
}
