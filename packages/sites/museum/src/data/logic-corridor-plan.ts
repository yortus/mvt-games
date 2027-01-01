import { BINAKOL } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createFloor, createPlantBlock, createPlinth } from './furniture';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import { CEILING_THICKNESS, createCeiling, type Skylight } from './skylight';
import { createWall, type WallOpening } from './wall';
import { hangOnWall } from './wall-spot';

// The corridor to the Logic gallery, south of the balcony and over the
// entrance hall. It runs east along the atrium's wall, and then turns south,
// to a window over the front of the museum. The gallery is on the right, just
// before the window. Skylights run all the way along it.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['logic-corridor'];
const FLOOR = FIRST_FLOOR;
/** Where the first part starts and ends, and how far the second one runs. */
const WEST_X = -1.5;
const EAST_X = 10.2;
const NORTH_Z = 10.35;
const TURN_Z = 13.3;
const SOUTH_Z = 24;
/** The west wall of the second part. */
const TURN_X = 7.2;
const CEILING = FLOOR + 3.4;
const TOP = CEILING + CEILING_THICKNESS;
/** The way in from the balcony, whose wall is round. This side of it is straight. */
const WAY_IN: WallOpening = { along: [-1.1, 1.1], y: [FLOOR - 0.3, FLOOR + 2.6] };

const WINDOW: WallOpening = { along: [TURN_X + 0.45, EAST_X - 0.45], y: [FLOOR + 0.6, FLOOR + 2.9] };
const SKYLIGHTS: readonly Skylight[] = [
    ...[0.75, 3.05, 5.35].map((x): Skylight => ({ x: [x - 0.95, x + 0.95], z: [NORTH_Z + 0.4, NORTH_Z + 1.8] })),
    ...[12.4, 15.1, 17.8, 20.5].map((z): Skylight => ({ x: [TURN_X + 0.8, EAST_X - 0.8], z: [z - 1.05, z + 1.05] })),
];
const PLANTS: readonly FloorSpot[] = [{ x: WEST_X + 0.4, z: TURN_Z - 0.4, floor: FLOOR }, { x: TURN_X + 0.4, z: SOUTH_Z - 0.4, floor: FLOOR }];

/** The sculpture in the corner, which the visitor walks toward as they come in. */
export const GROWN_PYRAMID_SPOT: FloorSpot = { x: 9.05, z: 11.45, floor: FLOOR };
/** The one on the way to the gallery, and the one by the window. */
export const HINGED_SQUARE_SPOT: FloorSpot = { x: 9.35, z: 15.2, floor: FLOOR };
export const KNIGHTS_TOUR_SPOT: FloorSpot = { x: 9.25, z: 22.3, floor: FLOOR };
/** The gallery's own doorway, on the right. */
export const LOGIC_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Logic', rooms: ROOMS, x: TURN_X, z: 18.8, floor: FLOOR, facing: EAST, width: 1.8,
});

export const LOGIC_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'logic-corridor',
        visibleRooms: ['logic-corridor', 'logic-gallery', 'atrium', 'nature-corridor', 'entrance', 'painting-corridor', 'night-corridor', 'film-corridor', 'lower-stairs'],
    },
    blocks: [
        ...createWalls(),
        ...createWindowBars(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, TURN_Z]),
        createSlab([TURN_X, EAST_X], [TURN_Z, SOUTH_Z]),
        // The floor reaches through the doorway from the atrium, and under the wall on each side of it, which is round
        createBlock({ look: 'oak', rooms: ROOMS, x: [WAY_IN.along[0] - 0.1, WAY_IN.along[1] + 0.1], y: [FLOOR - 0.3, FLOOR - 0.001], z: [9.85, NORTH_Z], isPassable: true }),
        ...createDoorwayBlocks(createDoorway({ gallery: 'Logic', rooms: ROOMS, x: 0, z: NORTH_Z, floor: FLOOR, facing: SOUTH })),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, TURN_X], z: [NORTH_Z, TURN_Z], ceiling: CEILING, skylights: SKYLIGHTS.slice(0, 3) }),
        ...createCeiling({ rooms: ROOMS, x: [TURN_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, skylights: SKYLIGHTS.slice(3) }),
        ...createDoorwayBlocks(LOGIC_GALLERY_DOORWAY),
        ...[GROWN_PYRAMID_SPOT, HINGED_SQUARE_SPOT, KNIGHTS_TOUR_SPOT].map((spot) => createPlinth(ROOMS, spot)),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        createFloor([WEST_X, EAST_X], [NORTH_Z, TURN_Z], FLOOR),
        createFloor([-1.1, 1.1], [9.85, NORTH_Z], FLOOR),
        // Through the doorway into the gallery
        createFloor([TURN_X - WALL_THICKNESS, EAST_X], [TURN_Z, SOUTH_Z], FLOOR),
    ],
    doorways: [LOGIC_GALLERY_DOORWAY],
    lamps: [{ x: 5.4, y: FLOOR + 1.9, z: 11.8, intensity: 4, range: 6 }, { x: 8.6, y: FLOOR + 1.9, z: 18.8, intensity: 5, range: 7 }],
    ceilingPanels: [],
    plants: PLANTS,
    artworks: hangOnWall({
        spots: [{ artwork: BINAKOL, fromLeft: 8.05, pictureHeight: 1.55 }],
        leftEnd: { x: EAST_X, z: NORTH_Z }, facing: WEST, floor: FLOOR, ceiling: CEILING, hasLights: false,
    }),
    wallTexts: [{
        title: 'Logic',
        text: 'The works in this gallery follow short lists of instructions, one step at a time, as a computer does. Several began as pencil-and-paper puzzles or as games with counters. It follows from a paper that Alan Turing wrote in 1936 that there is no general method for telling whether a set of instructions will ever come to an end. With many of the systems shown here, the only way to find out what happens is to let them run.',
        x: 4.4, y: FLOOR + 1.62, z: NORTH_Z, facing: SOUTH, width: 1.5,
    }],
    sculptureLabels: [{
        title: 'Parity Pyramid',
        text: 'The pyramid was built downwards from a single cube. In every layer a cube is placed wherever an odd number of the four places round the one above is filled. Edward Fredkin, an American computer scientist, studied rules of this kind and found that they make copies of any pattern they are given, which is why the whole pyramid is repeated inside itself.',
        ...placeLabel({ beside: GROWN_PYRAMID_SPOT, facing: (3 * Math.PI) / 4 }),
    }, {
        title: 'The Haberdasher\'s Puzzle',
        text: 'Four pieces joined by three hinges close up in one direction as a triangle and in the other as a square of the same area. Henry Dudeney set the problem in a London newspaper in 1902. A Mr McElroy of Manchester also found an answer in four pieces, and it is not certain which of them was first.',
        ...placeLabel({ beside: HINGED_SQUARE_SPOT, facing: (-3 * Math.PI) / 4 }),
    }, {
        title: 'Knight\'s Tour',
        text: 'A chess knight visits all 64 squares, landing on each of them once. The path climbs a little with every move so that it can be followed. Tours like this have been collected since the ninth century, when al-Adli recorded one in Baghdad. This one follows a rule published in 1823: always go to the square with the fewest ways out.',
        ...placeLabel({ beside: KNIGHTS_TOUR_SPOT, facing: (-3 * Math.PI) / 4 }),
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSlab(x: Extent, z: Extent): Block {
    return createBlock({ look: 'oak', rooms: ROOMS, x, y: [FLOOR - 0.3, FLOOR], z, isPassable: true });
}

function createWalls(): Block[] {
    const y: Extent = [FLOOR, TOP];
    const side: Extent = [NORTH_Z, SOUTH_Z + WALL_THICKNESS];
    return [
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [WEST_X - WALL_THICKNESS, EAST_X + WALL_THICKNESS], lowSide: NORTH_Z - WALL_THICKNESS, y, openings: [WAY_IN],
            skirtings: [{ side: 'high', floor: FLOOR, along: [WEST_X, EAST_X] }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [NORTH_Z, TURN_Z + WALL_THICKNESS], lowSide: WEST_X - WALL_THICKNESS, y,
            skirtings: [{ side: 'high', floor: FLOOR, along: [NORTH_Z, TURN_Z] }],
        }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: EAST_X, y, skirtings: [{ side: 'low', floor: FLOOR, along: [NORTH_Z, SOUTH_Z] }] }),
        // The gallery is on the other side of these two
        ...createWall({
            rooms: ['logic-corridor', 'logic-gallery'], axis: 'x', along: [WEST_X, TURN_X], lowSide: TURN_Z, y, skirtings: [{ side: 'low', floor: FLOOR }],
        }),
        ...createWall({
            rooms: ['logic-corridor', 'logic-gallery'], axis: 'z', along: [TURN_Z + WALL_THICKNESS, SOUTH_Z], lowSide: TURN_X - WALL_THICKNESS, y,
            openings: [createDoorwayOpening(LOGIC_GALLERY_DOORWAY)], skirtings: [{ side: 'high', floor: FLOOR }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [TURN_X, EAST_X], lowSide: SOUTH_Z, y, openings: [WINDOW], skirtings: [{ side: 'low', floor: FLOOR }],
        }),
    ];
}

function createWindowBars(): Block[] {
    const z: Extent = [SOUTH_Z + 0.12, SOUTH_Z + 0.17];
    const middle = (TURN_X + EAST_X) / 2;
    return [
        createBlock({ look: 'steel', rooms: ROOMS, x: [middle - 0.025, middle + 0.025], y: WINDOW.y, z }),
        createBlock({ look: 'steel', rooms: ROOMS, x: WINDOW.along, y: [FLOOR + 2.1, FLOOR + 2.15], z }),
    ];
}
