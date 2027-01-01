import { ATRIUM_NORTH_Z, ATRIUM_RADIUS, NORTH_END } from './atrium-frames';
import { NIGHT_ROOM_DOORWAY } from './atrium-plan';
import { type Block, createBlock, type Extent } from './block';
import { NORTH, WALL_THICKNESS } from './constants';
import { createDoorwayOpening } from './doorway';
import type { Frame } from './frame';
import { createFloor, createSlab } from './furniture';
import { createPassage } from './passage';
import type { DaylightFade, RoomId, RoomPlan } from './room-plan';
import { writeInCurve } from './wall-spot';

// The corridor to the Night Room, north of the atrium. It has no windows, no
// lamps and nothing in it but a few words on the way. It bends to the right,
// and gets darker with every step, so that the visitor's eyes are ready by
// the time they reach the room.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['night-corridor'];
const WIDTH = 2.6;
const CEILING = 2.5;
/** The atrium's wall is round, so the corridor starts a little way inside it. */
const START_Z = ATRIUM_NORTH_Z - ATRIUM_RADIUS - 0.1;
const STRAIGHT_LENGTH = 1.8;
const STRAIGHT: Frame = { x: -WIDTH / 2, z: START_Z, turn: NORTH };
const RADIUS = 6.3;
/** The bend, from north to east, with its outer wall on the left. */
const BEND: Frame = { x: RADIUS - WIDTH / 2, z: START_Z - STRAIGHT_LENGTH, turn: Math.PI, radius: RADIUS };
const BEND_LENGTH = (Math.PI / 2) * RADIUS;
/** The last few steps, up to the round wall of the room. */
const LAST: Frame = { x: BEND.x, z: BEND.z - RADIUS, turn: 0 };
const LAST_LENGTH = 0.14;

/** Where the corridor ends, at the Night Room's wall: the middle of it. */
export const NIGHT_CORRIDOR_END = { x: BEND.x, z: BEND.z - RADIUS + WIDTH / 2 } as const;

/** How the daylight fades, on the way from the atrium. It's gone before the visitor reaches the room. */
const NIGHT_FADE: DaylightFade = { x: 0, z: START_Z, length: 9 };

const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: 0, ceiling: CEILING, floorLook: 'slate', wallLook: 'night',
    parts: [{ frame: STRAIGHT, length: STRAIGHT_LENGTH }, { frame: BEND, length: BEND_LENGTH }, { frame: LAST, length: LAST_LENGTH }],
});
const words = writeInCurve({
    frame: BEND, along: 4.2, rooms: ROOMS, look: 'night', floor: 0, width: 1.4, isDark: true,
    title: 'The Night Room',
    text: 'Please allow a few moments for your eyes to adjust. The gallery ahead is lit only by the works themselves, which include lightning, fireflies, the aurora and a fireworks display. There is a bench inside. Visitors who are sensitive to light should be aware that some of the works contain bright flashes.',
});

export const NIGHT_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'night-corridor',
        visibleRooms: ['night-corridor', 'night-room', 'atrium', 'entrance', 'logic-corridor', 'chaos-corridor', 'mathematics-corridor', 'film-corridor', 'lower-stairs'],
        fade: NIGHT_FADE,
    },
    blocks: [
        ...passage.blocks,
        ...createPaint(),
        words.panel,
        // The floor reaches through the doorway from the atrium, and a little way under the wall on each side of it
        createSlab('slate', ROOMS, [-NIGHT_ROOM_DOORWAY.width / 2 - 0.1, NIGHT_ROOM_DOORWAY.width / 2 + 0.1], [START_Z, START_Z + 0.2], -0.001),
    ],
    walkingSurfaces: [
        ...passage.walkingSurfaces,
        createFloor([-NIGHT_ROOM_DOORWAY.width / 2, NIGHT_ROOM_DOORWAY.width / 2], [START_Z, START_Z + 0.2], 0),
        // Through the doorway into the room
        createFloor([BEND.x, BEND.x + WALL_THICKNESS + 0.1], [NIGHT_CORRIDOR_END.z - 0.8, NIGHT_CORRIDOR_END.z + 0.8], 0),
    ],
    doorways: [],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [words.wallText],
    outsideSeenFrom: ['atrium'],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Paints this side of the atrium's wall, which is the corridor's south end, round the doorway. */
function createPaint(): Block[] {
    const [west, east] = createDoorwayOpening(NIGHT_ROOM_DOORWAY).along;
    const createFace = (x: Extent, y: Extent): Block => createBlock({
        look: 'night', rooms: ROOMS, frame: NORTH_END, x, y, z: [-WALL_THICKNESS - 0.01, -WALL_THICKNESS], isPassable: true,
    });
    return [createFace([west - 0.7, west], [0, CEILING]), createFace([east, east + 0.7], [0, CEILING]), createFace([west, east], [NIGHT_ROOM_DOORWAY.height, CEILING])];
}
