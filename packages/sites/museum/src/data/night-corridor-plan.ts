import { NIGHT_ROOM_DOORWAY } from './atrium-plan';
import { type Block, createBlock, type Extent } from './block';
import { SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, createPaintRoundDoorway, type Doorway } from './doorway';
import { createFloor } from './furniture';
import type { DaylightFade, RoomId, RoomPlan } from './room-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';

// The corridor to the Night Room, north of the atrium. It has no windows, no
// lamps and nothing in it but a few words at the far end. It gets darker with
// every step, so that the visitor's eyes are ready by the time they reach the
// room, which is on the right.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['night-corridor'];
const WEST_X = -7.9;
const EAST_X = -4.8;
const SOUTH_Z = -10.3;
const NORTH_Z = -20;
const CEILING = 2.5;
const TOP = CEILING + CEILING_THICKNESS;
/** The top of the room's own walls, which are higher, and where they start. */
const ROOM_TOP = 3.2;
const ROOM_SOUTH_Z = -13;

/** How the daylight fades, on the way from the atrium. It's gone before the visitor reaches the room. */
const NIGHT_FADE: DaylightFade = { x: NIGHT_ROOM_DOORWAY.x, z: NIGHT_ROOM_DOORWAY.z, length: 7.5 };
/** The room's own doorway, on the right. */
export const NIGHT_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Night Room', rooms: ROOMS, x: EAST_X, z: -18.1, facing: WEST, width: 1.6, height: 2.16, hasNameOver: false,
});

export const NIGHT_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'night-corridor', minX: WEST_X - WALL_THICKNESS, maxX: EAST_X + WALL_THICKNESS, minY: -1, maxY: 4, minZ: NORTH_Z - WALL_THICKNESS, maxZ: SOUTH_Z + 0.15,
        visibleRooms: ['night-corridor', 'night-room', 'atrium', 'entrance', 'logic-corridor'],
        fade: NIGHT_FADE,
    },
    blocks: [
        ...createWalls(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z]),
        // The floor reaches through the doorway from the atrium
        createSlab(createDoorwayOpening(NIGHT_ROOM_DOORWAY).along, [SOUTH_Z, SOUTH_Z + WALL_THICKNESS]),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, look: 'night' }),
        ...createDoorwayBlocks(NIGHT_GALLERY_DOORWAY),
    ],
    walkingSurfaces: [
        createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z + WALL_THICKNESS], 0),
        // Through the doorway into the room
        createFloor([EAST_X, EAST_X + WALL_THICKNESS], createDoorwayOpening(NIGHT_GALLERY_DOORWAY).along, 0),
    ],
    doorways: [NIGHT_GALLERY_DOORWAY],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [{
        title: 'The Night Room',
        text: 'Please allow a few moments for your eyes to adjust. The gallery on your right is lit only by the works themselves, which include lightning, fireflies, the aurora and a fireworks display. There is a bench inside. Visitors who are sensitive to light should be aware that some of the works contain bright flashes.',
        x: (WEST_X + EAST_X) / 2, y: 1.55, z: NORTH_Z, facing: SOUTH, width: 1.4, isDark: true,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSlab(x: Extent, z: Extent): Block {
    return createBlock({ look: 'slate', rooms: ROOMS, x, y: [-0.3, 0], z, isPassable: true });
}

function createWalls(): Block[] {
    const y: Extent = [0, TOP];
    const createSide = (lowSide: number, along: Extent): Block[] => createWall({ rooms: ROOMS, axis: 'z', along, lowSide, y, look: 'night' });
    return [
        ...createSide(WEST_X - WALL_THICKNESS, [NORTH_Z - WALL_THICKNESS, SOUTH_Z]),
        ...createSide(EAST_X, [ROOM_SOUTH_Z, SOUTH_Z]),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X], lowSide: NORTH_Z - WALL_THICKNESS, y, look: 'night' }),
        // The room is on the other side of this one
        ...createWall({
            rooms: ['night-corridor', 'night-room'], axis: 'z', along: [NORTH_Z - WALL_THICKNESS, ROOM_SOUTH_Z], lowSide: EAST_X, y: [0, ROOM_TOP], look: 'night',
            openings: [createDoorwayOpening(NIGHT_GALLERY_DOORWAY)],
        }),
        // It hides the doorway from the atrium, so that daylight never shines in, and the visitor never sees in from there
        createBlock({ look: 'night', rooms: ROOMS, x: [EAST_X - 0.8, EAST_X], y: [0, CEILING], z: [-17.1, -16.85] }),
        // The atrium's own wall is the south wall, painted dark on this side
        ...createPaintRoundDoorway(NIGHT_ROOM_DOORWAY, { rooms: ROOMS, look: 'night', along: [WEST_X, EAST_X], y, z: [SOUTH_Z - 0.01, SOUTH_Z] }),
    ];
}
