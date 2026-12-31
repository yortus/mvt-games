import { CITY, OCEAN, PLANET, VALLEY_COLUMNS, VALLEY_FLAT, VALLEY_LIGHT, VALLEY_LINES, VALLEY_WEATHER } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { FIRST_FLOOR, NORTH, WALL_THICKNESS } from './constants';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { FILM_GALLERY_DOORWAY } from './film-corridor-plan';
import { type Frame, toMuseum } from './frame';
import { createColumn, createFloor, createSeat, createSlab, SEAT_WIDTH } from './furniture';
import type { GalleryPlan, RoomId } from './room-plan';
import { CEILING_THICKNESS } from './skylight';
import { createWall } from './wall';
import { hangInCurve, hangOnTurnedWall } from './wall-spot';

// The Film gallery is a small cinema, on pillars in the garden. It opens out
// like a fan, from the doorway at the back to the big screen, and its seats
// stand in curved rows. Four older screens lead up to the big one along the
// wall on the left, and each one is larger than the one before. The pictures
// light the room, as in the Night Room.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['film-gallery'];
const FLOOR = FIRST_FLOOR;
const CEILING = FLOOR + 4.4;
const MIDDLE_X = FILM_GALLERY_DOORWAY.x;
/** The face of its back wall, which is the corridor's. */
const SOUTH_Z = FILM_GALLERY_DOORWAY.z - WALL_THICKNESS;
/** The side walls would meet behind the back wall, `BACK` metres from it, and the screen's wall bends round that point. */
const BACK = 18.8;
const FAN = (12.8 * Math.PI) / 180;
const SCREEN_RADIUS = 33.4;
const SCREEN: Frame = { x: MIDDLE_X, z: SOUTH_Z + BACK, turn: NORTH - FAN, radius: SCREEN_RADIUS };
const SCREEN_LENGTH = 2 * FAN * SCREEN_RADIUS;
/** How far from that point the side walls start, and how long they are. */
const SIDE_START = BACK / Math.cos(FAN);
const SIDE_LENGTH = SCREEN_RADIUS - SIDE_START;
const BACK_HALF = BACK * Math.tan(FAN);
/** Each side wall, from left to right for someone who faces it. */
const WEST_WALL: Frame = { ...toMuseum(SCREEN, 0, SCREEN_RADIUS - SIDE_START, { x: 0, z: 0 }), turn: NORTH - FAN };
const EAST_WALL: Frame = { ...toMuseum(SCREEN, SCREEN_LENGTH, 0, { x: 0, z: 0 }), turn: Math.PI / 2 + FAN };

const DOORWAY = { ...FILM_GALLERY_DOORWAY, rooms: ROOMS, z: SOUTH_Z, facing: NORTH };
const DARK = { floor: FLOOR, ceiling: CEILING, isInTheDark: true };
const y: Extent = [FLOOR - 0.3, CEILING + CEILING_THICKNESS];
const screen = hangInCurve({
    spots: [{ artwork: VALLEY_LIGHT, fromLeft: SCREEN_LENGTH / 2, pictureHeight: 2.6, middleHeight: 2 }], frame: SCREEN, rooms: ROOMS, look: 'wine', ...DARK,
});

export const FILM_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'film-gallery', visibleRooms: ['film-gallery', 'film-corridor'], isDark: true },
    blocks: [
        ...createWall({ rooms: ROOMS, frame: SCREEN, axis: 'x', along: [-0.3, SCREEN_LENGTH + 0.3], lowSide: -WALL_THICKNESS, y, look: 'wine' }),
        ...[WEST_WALL, EAST_WALL].flatMap((frame) => createWall({ rooms: ROOMS, frame, axis: 'x', along: [0, SIDE_LENGTH], lowSide: -WALL_THICKNESS, y, look: 'wine' })),
        ...createSlabs(),
        ...createDoorwayBlocks(DOORWAY),
        ...screen.panels,
        ...createSeats(),
        // What holds it up, in the garden
        ...[1.2, 5, 8.8, 12.4].flatMap((out) => [1.2, SCREEN_LENGTH / 2, SCREEN_LENGTH - 1.2].map((along) => (
            createColumn(ROOMS, { ...toMuseum(SCREEN, along, out, { x: 0, z: 0 }), floor: 0 }, FLOOR - 0.25, 0.17)
        ))).filter((_, i) => isInTheGarden(i)),
    ],
    walkingSurfaces: [
        createFloor([0, SCREEN_LENGTH], [0, SCREEN_RADIUS - SIDE_START], FLOOR, SCREEN),
        createFloor([MIDDLE_X - BACK_HALF, MIDDLE_X + BACK_HALF], [SOUTH_Z - 1, SOUTH_Z], FLOOR),
    ],
    doorways: [],
    lamps: [],
    ceilingPanels: [],
    plants: [],
    // Clockwise from the doorway, from the oldest way to draw the valley to the newest
    artworks: [
        ...hangOnTurnedWall({
            spots: [
                { artwork: VALLEY_LINES, fromLeft: 1.45, pictureHeight: 1.2 },
                { artwork: VALLEY_FLAT, fromLeft: 4.55, pictureHeight: 1.25 },
                { artwork: VALLEY_COLUMNS, fromLeft: 7.9, pictureHeight: 1.35 },
                { artwork: VALLEY_WEATHER, fromLeft: 11.75, pictureHeight: 1.5 },
            ],
            frame: WEST_WALL, ...DARK,
        }),
        ...screen.artworks,
        ...hangOnTurnedWall({ spots: [{ artwork: OCEAN, fromLeft: 2.8 }, { artwork: CITY, fromLeft: 7.45 }, { artwork: PLANET, fromLeft: 11.65 }], frame: EAST_WALL, ...DARK }),
    ],
    arrival: { x: MIDDLE_X, z: SOUTH_Z - 1.2, floor: FLOOR, heading: NORTH },
    middle: { x: MIDDLE_X, z: SOUTH_Z - 7.5 },
    outsideSeenFrom: ['atrium', 'mathematics-corridor'],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates the floor and the ceiling: a fan, and a strip along the back wall, which is straight. */
function createSlabs(): Block[] {
    const strip: Extent = [MIDDLE_X - BACK_HALF, MIDDLE_X + BACK_HALF];
    const [doorwayWest, doorwayEast] = createDoorwayOpening(FILM_GALLERY_DOORWAY).along;
    return [
        createSlab('slate', ROOMS, [0, SCREEN_LENGTH], [0, SCREEN_RADIUS - SIDE_START], FLOOR, SCREEN),
        createSlab('slate', ROOMS, strip, [SOUTH_Z - 0.8, SOUTH_Z], FLOOR - 0.001),
        // The doorway's sill
        createSlab('slate', ROOMS, [doorwayWest, doorwayEast], [SOUTH_Z, FILM_GALLERY_DOORWAY.z], FLOOR),
        createBlock({ look: 'dark', rooms: ROOMS, frame: SCREEN, x: [0, SCREEN_LENGTH], y: [CEILING, CEILING + CEILING_THICKNESS], z: [0, SCREEN_RADIUS - SIDE_START], isPassable: true }),
        createBlock({ look: 'dark', rooms: ROOMS, x: strip, y: [CEILING + 0.001, CEILING + CEILING_THICKNESS], z: [SOUTH_Z - 0.8, SOUTH_Z], isPassable: true }),
    ];
}

/** Creates three curved rows of seats that face the big screen, with an aisle up the middle. */
function createSeats(): Block[] {
    const screenZ = SCREEN.z - SCREEN_RADIUS;
    const blocks: Block[] = [];
    [6.1, 7.6, 9.1].forEach((radius, row) => {
        const count = 3 + (row > 0 ? 1 : 0);
        for (let i = 0; i < count; i++) {
            for (const side of [-1, 1]) {
                const angle = Math.PI / 2 - (side * (0.78 + SEAT_WIDTH * (i + 0.5))) / radius;
                blocks.push(...createSeat(ROOMS, { x: MIDDLE_X + radius * Math.cos(angle), z: screenZ + radius * Math.sin(angle), floor: FLOOR }, angle + Math.PI));
            }
        }
    });
    return blocks;
}

/** Whether a pillar stands clear of the Night Room, which is below the north end. */
function isInTheGarden(index: number): boolean {
    const [out, along] = [Math.floor(index / 3), index % 3];
    return out > 1 || along === 2;
}
