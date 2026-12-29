import { CITY, OCEAN, PLANET, VALLEY_COLUMNS, VALLEY_FLAT, VALLEY_LIGHT, VALLEY_LINES, VALLEY_WEATHER } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { FILM_GALLERY_DOORWAY } from './film-corridor-plan';
import { createFloor, createSeats } from './furniture';
import type { GalleryRoomPlan } from './gallery-room-plan';
import type { RoomId } from './room-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';
import { hangOnWall } from './wall-spot';

// The Film gallery is a small cinema, on pillars in the garden. The visitor
// comes in at the back, behind the seats, with the big screen straight ahead.
// Four older screens lead up to it along the wall on the left, and each one is
// larger than the one before. The pictures light the room, as in the Night
// Room.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['film-gallery'];
const FLOOR = FIRST_FLOOR;
const WEST_X = 10;
const EAST_X = 20;
const NORTH_Z = -28.1;
const SOUTH_Z = -13.6;
const CEILING = FLOOR + 4.4;
const DOORWAY = { ...FILM_GALLERY_DOORWAY, rooms: ROOMS, z: SOUTH_Z, facing: NORTH };
const DARK = { floor: FLOOR, ceiling: CEILING, isInTheDark: true };
/** Three rows of seats, on each side of an aisle that runs from the doorway to the big screen. */
const ROW_ZS = [-22.9, -21.4, -19.9];
const SEATS_IN_ROW = 3;
const SEATS_OUT = 1.63;

export const FILM_GALLERY_PLAN: GalleryRoomPlan = {
    room: {
        id: 'film-gallery', minX: WEST_X - WALL_THICKNESS, maxX: EAST_X + WALL_THICKNESS, minY: FLOOR - 1, maxY: FLOOR + 5,
        minZ: NORTH_Z - WALL_THICKNESS, maxZ: SOUTH_Z + 0.15,
        visibleRooms: ['film-gallery', 'film-corridor'],
        isDark: true,
    },
    blocks: [
        ...createWalls(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z]),
        // The doorway's sill
        createSlab(createDoorwayOpening(FILM_GALLERY_DOORWAY).along, [SOUTH_Z, SOUTH_Z + WALL_THICKNESS]),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, look: 'dark' }),
        ...createDoorwayBlocks(DOORWAY),
        ...ROW_ZS.flatMap((z) => [-SEATS_OUT, SEATS_OUT].flatMap((out) => createSeats(ROOMS, { x: DOORWAY.x + out, z, floor: FLOOR }, SEATS_IN_ROW))),
    ],
    walkingSurfaces: [createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR)],
    doorways: [],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    // Clockwise from the doorway, from the oldest way to draw the valley to the newest
    artworks: [
        ...hangOnWall({
            spots: [
                { artwork: VALLEY_LINES, fromLeft: 1.45, pictureHeight: 1.2 },
                { artwork: VALLEY_FLAT, fromLeft: 4.55, pictureHeight: 1.25 },
                { artwork: VALLEY_COLUMNS, fromLeft: 7.9, pictureHeight: 1.35 },
                { artwork: VALLEY_WEATHER, fromLeft: 11.75, pictureHeight: 1.5 },
            ],
            leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, ...DARK,
        }),
        ...hangOnWall({ spots: [{ artwork: VALLEY_LIGHT, fromLeft: 4.63, pictureHeight: 2.5, middleHeight: 1.95 }], leftEnd: { x: WEST_X, z: NORTH_Z }, facing: SOUTH, ...DARK }),
        ...hangOnWall({
            spots: [{ artwork: OCEAN, fromLeft: 2.8 }, { artwork: CITY, fromLeft: 7.45 }, { artwork: PLANET, fromLeft: 11.65 }],
            leftEnd: { x: EAST_X, z: NORTH_Z }, facing: WEST, ...DARK,
        }),
    ],
    arrival: { x: DOORWAY.x, z: SOUTH_Z - 1.2, floor: FLOOR, heading: NORTH },
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSlab(x: Extent, z: Extent): Block {
    return createBlock({ look: 'slate', rooms: ROOMS, x, y: [FLOOR - 0.3, FLOOR], z, isPassable: true });
}

/** Creates the room's own walls. The corridor's is the south one. */
function createWalls(): Block[] {
    const y: Extent = [FLOOR, CEILING + CEILING_THICKNESS];
    const side: Extent = [NORTH_Z - WALL_THICKNESS, SOUTH_Z];
    return [
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: WEST_X - WALL_THICKNESS, y, look: 'wine' }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: EAST_X, y, look: 'wine' }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X], lowSide: NORTH_Z - WALL_THICKNESS, y, look: 'wine' }),
    ];
}
