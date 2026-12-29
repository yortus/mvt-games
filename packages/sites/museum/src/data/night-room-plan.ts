import { AURORA, FIREFLIES, FIREWORKS, GALAXY, LIGHTNING, SCOPE, TRACKS } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { createBench, createFloor } from './furniture';
import type { GalleryRoomPlan } from './gallery-room-plan';
import { NIGHT_GALLERY_DOORWAY } from './night-corridor-plan';
import type { RoomId } from './room-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';
import { hangOnWall } from './wall-spot';

// The Night Room, in a low wing in the garden, north of the atrium. It has no
// lamps, so all the light comes from the pictures. Its floor is polished
// black, and shows them again, upside down. That's drawn as it would be if
// the floor were a pool: each picture hangs a second time below it, in a pit
// as deep as the room is high.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['night-room'];
const WEST_X = -4.5;
const EAST_X = 8.5;
const NORTH_Z = -23.4;
const SOUTH_Z = -13.3;
/** Where the corridor's wall, which is the rest of the west wall, stops. */
const CORRIDOR_NORTH_Z = -20.3;
const CEILING = 3;
const TOP = CEILING + CEILING_THICKNESS;
const DOORWAY = { ...NIGHT_GALLERY_DOORWAY, rooms: ROOMS, x: WEST_X, facing: EAST };
const SILL_Y: Extent = [-0.3, 0];
const DARK = { floor: 0, ceiling: CEILING, isInTheDark: true, hasMirrorFloor: true };

export const NIGHT_ROOM_PLAN: GalleryRoomPlan = {
    room: {
        id: 'night-room', minX: WEST_X - 0.15, maxX: EAST_X + WALL_THICKNESS, minY: -1, maxY: 4, minZ: NORTH_Z - WALL_THICKNESS, maxZ: SOUTH_Z + WALL_THICKNESS,
        visibleRooms: ['night-room', 'night-corridor'],
        isDark: true,
    },
    blocks: [
        ...createWalls(),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, look: 'night' }),
        createBlock({ look: 'pool', rooms: ROOMS, x: [WEST_X, EAST_X], y: [-0.02, 0], z: [NORTH_Z, SOUTH_Z], isPassable: true }),
        createBlock({ look: 'night', rooms: ROOMS, x: [WEST_X, EAST_X], y: [-TOP, -CEILING], z: [NORTH_Z, SOUTH_Z], isPassable: true }),
        // The doorway's sill
        createBlock({ look: 'slate', rooms: ROOMS, x: [WEST_X - WALL_THICKNESS, WEST_X], y: SILL_Y, z: createDoorwayOpening(NIGHT_GALLERY_DOORWAY).along, isPassable: true }),
        ...createDoorwayBlocks(DOORWAY),
        ...createBench(ROOMS, { x: 2.6, z: DOORWAY.z, floor: 0 }, 'z'),
    ],
    walkingSurfaces: [createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], 0)],
    doorways: [],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    // Clockwise from the doorway, as a visitor would go round who starts on the left
    artworks: [
        ...hangOnWall({ spots: [{ artwork: AURORA, fromLeft: 3, pictureHeight: 1.7 }, { artwork: GALAXY, fromLeft: 9.1, pictureHeight: 1.8 }], leftEnd: { x: WEST_X, z: NORTH_Z }, facing: SOUTH, ...DARK }),
        ...hangOnWall({ spots: [{ artwork: FIREWORKS, fromLeft: 4.7, pictureHeight: 2.3, middleHeight: 1.6 }], leftEnd: { x: EAST_X, z: NORTH_Z }, facing: WEST, ...DARK }),
        ...hangOnWall({ spots: [{ artwork: LIGHTNING, fromLeft: 3, pictureHeight: 1.9 }, { artwork: FIREFLIES, fromLeft: 8.8, pictureHeight: 1.8 }], leftEnd: { x: EAST_X, z: SOUTH_Z }, facing: NORTH, ...DARK }),
        // On each side of the doorway, for the way out
        ...hangOnWall({ spots: [{ artwork: SCOPE, fromLeft: 1.7, pictureHeight: 1.6 }, { artwork: TRACKS, fromLeft: 7.5, pictureHeight: 1.6 }], leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, ...DARK }),
    ],
    arrival: { x: WEST_X + 1.2, z: DOORWAY.z, floor: 0, heading: EAST },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates the room's own walls. They reach down into the pit, which the floor shows as their reflections. */
function createWalls(): Block[] {
    const y: Extent = [-TOP, TOP];
    const ends: Extent = [NORTH_Z - WALL_THICKNESS, SOUTH_Z + WALL_THICKNESS];
    const across: Extent = [WEST_X, EAST_X];
    return [
        ...createWall({ rooms: ROOMS, axis: 'x', along: across, lowSide: NORTH_Z - WALL_THICKNESS, y, look: 'night' }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: across, lowSide: SOUTH_Z, y, look: 'night' }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: ends, lowSide: EAST_X, y, look: 'night' }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: [ends[0], CORRIDOR_NORTH_Z], lowSide: WEST_X - WALL_THICKNESS, y, look: 'night' }),
        // Below the corridor's wall, round the doorway's sill
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [CORRIDOR_NORTH_Z, ends[1]], lowSide: WEST_X - WALL_THICKNESS, y: [-TOP, 0], look: 'night',
            openings: [{ along: createDoorwayOpening(NIGHT_GALLERY_DOORWAY).along, y: SILL_Y }],
        }),
    ];
}
