import { AURORA, FIREFLIES, FIREWORKS, GALAXY, LIGHTNING, SCOPE, TRACKS } from '../artworks';
import { createBlock, type Extent } from './block';
import { EAST, WALL_THICKNESS, WEST } from './constants';
import type { Dome } from './curved-ceiling';
import { createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import type { FloorPoint, Frame } from './frame';
import { createFloor, createRoundBench, createSlab } from './furniture';
import { NIGHT_CORRIDOR_END } from './night-corridor-plan';
import type { GalleryPlan, RoomId } from './room-plan';
import { createWall } from './wall';
import { hangInCurve } from './wall-spot';

// The Night Room is round, under a dark dome with stars on it, in the garden
// north of the atrium. It has no lamps, so all the light comes from the
// pictures. Its floor is polished black, and shows them again, upside down.
// That's drawn as it would be if the floor were a pool: each picture hangs a
// second time below it, and so does the dome, in a pit as deep as the room is
// high.

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A sky with stars on it, on the inside of a dome. */
export interface NightSky {
    readonly dome: Dome;
    readonly starCount: number;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['night-room'];
/** How far it is from the middle to the wall, and how big the pit below is, which the lawn goes round. */
const RADIUS = 6.6;
export const NIGHT_PIT_RADIUS = RADIUS + WALL_THICKNESS;
const ROUND = 2 * Math.PI * RADIUS;
const MIDDLE: FloorPoint = { x: NIGHT_CORRIDOR_END.x + NIGHT_PIT_RADIUS, z: NIGHT_CORRIDOR_END.z };
export const NIGHT_ROOM_MIDDLE: FloorPoint = MIDDLE;
const WALL_TOP = 2.75;
const DOME_RISE = 1.65;
/** The wall, clockwise from the east, so that the doorway, in the west, is half way along it. */
const WALL: Frame = { ...MIDDLE, turn: EAST, radius: RADIUS };
/** The same circle from the doorway, for the artworks. */
const FROM_DOORWAY: Frame = { ...MIDDLE, turn: WEST, radius: RADIUS };
const DOORWAY: Doorway = createDoorwayInWall({
    gallery: 'Night Room', rooms: ROOMS, frame: WALL, along: ROUND / 2, width: 1.6, height: 2.16, hasNameOver: false,
});
const DOME: Dome = { kind: 'dome', look: 'night', rooms: ROOMS, ...MIDDLE, radius: RADIUS, holeRadius: 0, base: WALL_TOP, rise: DOME_RISE };
const y: Extent = [-WALL_TOP, WALL_TOP + 0.1];
const DISC: Extent = [0, ROUND];

/** The stars on its dome. */
export const NIGHT_SKY: NightSky = { dome: DOME, starCount: 420 };

const hung = hangInCurve({
    // Clockwise from the doorway. The largest is across from it, and the two beside it are for the way out
    spots: [
        { artwork: SCOPE, fromLeft: 4, pictureHeight: 1.4 },
        { artwork: AURORA, fromLeft: 9.6, pictureHeight: 1.6 },
        { artwork: GALAXY, fromLeft: 15.2, pictureHeight: 1.6 },
        { artwork: FIREWORKS, fromLeft: ROUND / 2, pictureHeight: 1.9 },
        { artwork: LIGHTNING, fromLeft: 26.3, pictureHeight: 1.6 },
        { artwork: FIREFLIES, fromLeft: 31.9, pictureHeight: 1.6 },
        { artwork: TRACKS, fromLeft: 37.4, pictureHeight: 1.4 },
    ],
    frame: FROM_DOORWAY, rooms: ROOMS, look: 'night', floor: 0, ceiling: WALL_TOP, isInTheDark: true, hasMirrorFloor: true,
});

export const NIGHT_ROOM_PLAN: GalleryPlan = {
    room: { id: 'night-room', visibleRooms: ['night-room', 'night-corridor'], isDark: true },
    blocks: [
        ...createWall({
            rooms: ['night-room', 'night-corridor'], frame: WALL, axis: 'x', along: DISC, lowSide: -WALL_THICKNESS, y, look: 'night', openings: [createDoorwayOpening(DOORWAY)],
        }),
        createBlock({ look: 'pool', rooms: ROOMS, frame: WALL, x: DISC, y: [-0.02, 0], z: [0, RADIUS], isPassable: true }),
        // The doorway's sill, a hair lower than the pool, so that the two never flicker where they overlap
        createSlab('slate', ['night-room', 'night-corridor'], [NIGHT_CORRIDOR_END.x, MIDDLE.x - RADIUS + 0.05], [MIDDLE.z - 0.9, MIDDLE.z + 0.9], -0.001),
        ...createDoorwayBlocks({ ...DOORWAY, rooms: ROOMS }),
        ...hung.panels,
        ...createRoundBench(ROOMS, { ...MIDDLE, floor: 0 }, 1.1),
    ],
    walkingSurfaces: [createFloor(DISC, [0, RADIUS], 0, WALL)],
    doorways: [DOORWAY],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    artworks: hung.artworks,
    curvedCeilings: [DOME, { ...DOME, base: -WALL_TOP, rise: -DOME_RISE }],
    arrival: { x: MIDDLE.x - RADIUS + 1.2, z: MIDDLE.z, floor: 0, heading: EAST },
    middle: MIDDLE,
    outsideSeenFrom: ['atrium', 'mathematics-corridor'],
};
