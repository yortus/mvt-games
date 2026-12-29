import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createBench, createFloor, createPlantBlock, createPlinth } from './furniture';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import {
    BALCONY_SOUTH_EDGE_Z, FIRST_FLIGHT_HALF_WIDTH, LANDING, PLATFORM_SOUTH_Z, SIDE_FLIGHT_MAX_X, SIDE_FLIGHT_MIN_X, STAIRCASE_BLOCKS, STAIRCASE_SURFACES,
    STAIRS_NORTH_Z, STAIRS_SOUTH_Z,
} from './staircase-plan';
import { createWall, type WallOpening } from './wall';

// The atrium is 16 m by 20 m and 10 m high, with a glass roof. A balcony runs
// along its west, south and east sides, and the grand staircase climbs to it.
// The ways to seven of the galleries are here, three on the ground floor and
// four on the first. The way down to the eighth is in the entrance.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const HALF_WIDTH = 8;
const HALF_LENGTH = 10;
const HEIGHT = 10;
const ROOMS: readonly RoomId[] = ['atrium'];

/** The opening between the entrance and the atrium. */
export const ENTRANCE_OPENING: WallOpening = { along: [-2.4, 2.4], y: [0, 3] };
/** The ways to the galleries' corridors. */
export const CHAOS_DOORWAY: Doorway = createDoorway({
    gallery: 'Chaos', rooms: ROOMS, x: -HALF_WIDTH, z: PLATFORM_SOUTH_Z, facing: EAST,
});
export const MATHEMATICS_DOORWAY: Doorway = createDoorway({
    gallery: 'Mathematics', rooms: ROOMS, x: HALF_WIDTH, z: PLATFORM_SOUTH_Z, facing: WEST,
});
export const NATURE_DOORWAY: Doorway = createDoorway({
    gallery: 'Nature', rooms: ROOMS, x: -HALF_WIDTH, z: PLATFORM_SOUTH_Z, floor: FIRST_FLOOR, facing: EAST,
});
export const LOGIC_DOORWAY: Doorway = createDoorway({
    gallery: 'Logic', rooms: ROOMS, x: 0, z: HALF_LENGTH, floor: FIRST_FLOOR, facing: NORTH,
});
export const PAINTING_DOORWAY: Doorway = createDoorway({
    gallery: 'Painting', rooms: ROOMS, x: HALF_WIDTH, z: PLATFORM_SOUTH_Z, floor: FIRST_FLOOR, facing: WEST,
});
/**
 * It's to the left of the stairs, as far over as it can be, and low, so a
 * visitor who has just come in sees it and its name between the flights and
 * the balcony.
 */
export const NIGHT_ROOM_DOORWAY: Doorway = createDoorway({
    gallery: 'Night Room', rooms: ROOMS, x: -6.98, z: -HALF_LENGTH, facing: SOUTH, width: 1.6, height: 2.16,
});
/** The tall window fills the middle of the north wall, so this one is at the end of the east balcony. */
export const FILM_DOORWAY: Doorway = createDoorway({
    gallery: 'Film', rooms: ROOMS, x: 6.5, z: -HALF_LENGTH, floor: FIRST_FLOOR, facing: SOUTH, width: 1.8,
});
/** The sculpture on the landing. */
export const KLEIN_BOTTLE_SPOT: FloorSpot = { x: 0, z: -8.5, floor: LANDING };

const STAIRS_WINDOW: WallOpening = { along: [-4, 4], y: [3.3, 9.2] };
const HIGH_WINDOW: WallOpening = { along: [-6, 6], y: [8.95, 9.6] };
const PLANTS: readonly FloorSpot[] = [
    { x: -7.4, z: 9.4, floor: 0 },
    { x: 7.4, z: 9.4, floor: 0 },
    { x: -7.4, z: -9.4, floor: FIRST_FLOOR },
    { x: -7.4, z: 9.4, floor: FIRST_FLOOR },
    { x: 7.4, z: 9.4, floor: FIRST_FLOOR },
];
const DOORWAYS: readonly Doorway[] = [CHAOS_DOORWAY, MATHEMATICS_DOORWAY, NIGHT_ROOM_DOORWAY, NATURE_DOORWAY, PAINTING_DOORWAY, LOGIC_DOORWAY, FILM_DOORWAY];

export const ATRIUM_PLAN: RoomPlan = {
    room: {
        id: 'atrium', minX: -HALF_WIDTH - 0.15, maxX: HALF_WIDTH + 0.15, minY: -1, maxY: 11, minZ: -HALF_LENGTH - WALL_THICKNESS, maxZ: HALF_LENGTH + 0.15,
        visibleRooms: ['atrium', 'entrance', 'chaos-corridor', 'mathematics-corridor', 'nature-corridor', 'logic-corridor', 'night-corridor', 'painting-corridor', 'film-corridor', 'seeing-corridor'],
    },
    blocks: [
        ...createWalls(),
        ...createWindowBars(),
        ...createRoofBeams(),
        ...createFloorSlabs(),
        ...STAIRCASE_BLOCKS,
        ...DOORWAYS.flatMap(createDoorwayBlocks),
        createPlinth(ROOMS, KLEIN_BOTTLE_SPOT),
        // In the quiet place beneath the landing
        ...createBench(ROOMS, { x: 0, z: -9.4, floor: 0 }, 'x'),
        ...createBench(ROOMS, { x: -7.55, z: 6.4, floor: 0 }, 'z'),
        ...createBench(ROOMS, { x: 7.55, z: 6.4, floor: 0 }, 'z'),
        ...createBench(ROOMS, { x: -7.55, z: -4, floor: FIRST_FLOOR }, 'z'),
        ...createBench(ROOMS, { x: 7.55, z: -4, floor: FIRST_FLOOR }, 'z'),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        // The ground floor, in four parts round the first flight, which is solid. A floor inside the flight would stay
        // the closest surface to a visitor at its foot, so they would never start to climb
        createFloor([-HALF_WIDTH, -FIRST_FLIGHT_HALF_WIDTH], [-HALF_LENGTH, HALF_LENGTH], 0),
        createFloor([FIRST_FLIGHT_HALF_WIDTH, HALF_WIDTH], [-HALF_LENGTH, HALF_LENGTH], 0),
        createFloor([-FIRST_FLIGHT_HALF_WIDTH, FIRST_FLIGHT_HALF_WIDTH], [STAIRS_SOUTH_Z, HALF_LENGTH], 0),
        createFloor([-FIRST_FLIGHT_HALF_WIDTH, FIRST_FLIGHT_HALF_WIDTH], [-HALF_LENGTH, STAIRS_NORTH_Z], 0),
        ...STAIRCASE_SURFACES,
        ...listBalconyFloors().map(([x, z]) => createFloor(x, z, FIRST_FLOOR)),
    ],
    doorways: DOORWAYS,
    lamps: [
        // Under the balcony, where the daylight doesn't reach
        { x: -6.2, y: 4, z: 2, intensity: 9, range: 6 },
        { x: 6.2, y: 4, z: 2, intensity: 9, range: 6 },
        { x: 0, y: 1.9, z: -7.6, intensity: 2.5, range: 4 },
    ],
    ceilingPanels: [],
    plants: PLANTS,
    artworks: [],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createWalls(): Block[] {
    const y: Extent = [0, HEIGHT];
    const along: Extent = [-HALF_WIDTH, HALF_WIDTH];
    const side: Extent = [-HALF_LENGTH - WALL_THICKNESS, HALF_LENGTH + WALL_THICKNESS];
    const bothFloors = (skirtingSide: 'low' | 'high') => [
        { side: skirtingSide, floor: 0, along: [-HALF_LENGTH, HALF_LENGTH] },
        { side: skirtingSide, floor: FIRST_FLOOR, along: [-HALF_LENGTH, HALF_LENGTH] },
    ] as const;
    return [
        ...createWall({
            rooms: ['atrium', 'chaos-corridor', 'nature-corridor'], axis: 'z', along: side, lowSide: -HALF_WIDTH - WALL_THICKNESS, y,
            openings: [CHAOS_DOORWAY, NATURE_DOORWAY].map(createDoorwayOpening), skirtings: bothFloors('high'),
        }),
        ...createWall({
            rooms: ['atrium', 'mathematics-corridor', 'logic-corridor', 'painting-corridor'], axis: 'z', along: side, lowSide: HALF_WIDTH, y,
            openings: [MATHEMATICS_DOORWAY, PAINTING_DOORWAY].map(createDoorwayOpening), skirtings: bothFloors('low'),
        }),
        ...createWall({
            rooms: ['atrium', 'night-corridor', 'film-corridor'], axis: 'x', along, lowSide: -HALF_LENGTH - WALL_THICKNESS, y,
            openings: [...[NIGHT_ROOM_DOORWAY, FILM_DOORWAY].map(createDoorwayOpening), STAIRS_WINDOW],
            skirtings: [
                { side: 'high', floor: 0 },
                { side: 'high', floor: LANDING, along: [-SIDE_FLIGHT_MAX_X, SIDE_FLIGHT_MAX_X] },
                { side: 'high', floor: FIRST_FLOOR, along: [-HALF_WIDTH, -SIDE_FLIGHT_MAX_X] },
                { side: 'high', floor: FIRST_FLOOR, along: [SIDE_FLIGHT_MAX_X, HALF_WIDTH] },
            ],
        }),
        ...createWall({
            rooms: ['atrium', 'entrance', 'logic-corridor'], axis: 'x', along, lowSide: HALF_LENGTH, y,
            openings: [ENTRANCE_OPENING, createDoorwayOpening(LOGIC_DOORWAY), HIGH_WINDOW],
            skirtings: [{ side: 'low', floor: 0 }, { side: 'low', floor: FIRST_FLOOR }, { side: 'high', floor: 0, along: [-6, 6] }, { side: 'high', floor: FIRST_FLOOR, along: [-1.5, HALF_WIDTH] }],
        }),
    ];
}

function createWindowBars(): Block[] {
    const north = (x: Extent, y: Extent): Block => createBlock({ look: 'steel', rooms: ROOMS, x, y, z: [-10.2, -10.1] });
    const south = (x: Extent, y: Extent): Block => createBlock({ look: 'steel', rooms: ROOMS, x, y, z: [10.1, 10.2] });
    return [
        ...[-2, 0, 2].map((x) => north([x - 0.04, x + 0.04], STAIRS_WINDOW.y)),
        ...[5.3, 7.3].map((y) => north(STAIRS_WINDOW.along, [y - 0.04, y + 0.04])),
        ...[-4, -2, 0, 2, 4].map((x) => south([x - 0.04, x + 0.04], HIGH_WINDOW.y)),
    ];
}

/** Creates the glass roof's beams. The glass itself isn't drawn, so the sky shows between them, and the sun shines through. */
function createRoofBeams(): Block[] {
    const edgeX = HALF_WIDTH + WALL_THICKNESS;
    const edgeZ = HALF_LENGTH + WALL_THICKNESS;
    const beams: Block[] = [];
    for (let z = -HALF_LENGTH; z <= HALF_LENGTH; z += 2.5) {
        beams.push(createBlock({ look: 'steel', rooms: ROOMS, x: [-edgeX, edgeX], y: [HEIGHT, HEIGHT + 0.35], z: [z - 0.07, z + 0.07] }));
    }
    for (let x = -HALF_WIDTH; x <= HALF_WIDTH; x += 2) {
        beams.push(createBlock({ look: 'steel', rooms: ROOMS, x: [x - 0.04, x + 0.04], y: [HEIGHT + 0.1, HEIGHT + 0.25], z: [-edgeZ, edgeZ] }));
    }
    return beams;
}

/** Returns the parts of the balcony, with a platform where each flight arrives. */
function listBalconyFloors(): readonly (readonly [x: Extent, z: Extent])[] {
    return [
        [[-HALF_WIDTH, -SIDE_FLIGHT_MAX_X], [-HALF_LENGTH, HALF_LENGTH]],
        [[SIDE_FLIGHT_MAX_X, HALF_WIDTH], [-HALF_LENGTH, HALF_LENGTH]],
        [[-SIDE_FLIGHT_MAX_X, SIDE_FLIGHT_MAX_X], [BALCONY_SOUTH_EDGE_Z, HALF_LENGTH]],
        [[-SIDE_FLIGHT_MAX_X, -SIDE_FLIGHT_MIN_X], [STAIRS_SOUTH_Z, PLATFORM_SOUTH_Z]],
        [[SIDE_FLIGHT_MIN_X, SIDE_FLIGHT_MAX_X], [STAIRS_SOUTH_Z, PLATFORM_SOUTH_Z]],
    ];
}

function createFloorSlabs(): Block[] {
    // A raised floor is stone on top, and plaster underneath, where it's the ceiling of the floor below
    const createRaisedFloor = (x: Extent, z: Extent, top: number): Block[] => [
        createBlock({ look: 'stone', rooms: ROOMS, x, y: [top - 0.07, top], z, isPassable: true }),
        createBlock({ look: 'plaster', rooms: ROOMS, x, y: [top - 0.25, top - 0.07], z, isPassable: true }),
    ];
    return [
        createBlock({
            look: 'stone', rooms: ROOMS, x: [-HALF_WIDTH, HALF_WIDTH], y: [-0.3, 0], z: [-HALF_LENGTH, HALF_LENGTH + WALL_THICKNESS], isPassable: true,
        }),
        ...createRaisedFloor([-SIDE_FLIGHT_MAX_X, SIDE_FLIGHT_MAX_X], [-HALF_LENGTH, STAIRS_NORTH_Z], LANDING),
        ...listBalconyFloors().flatMap(([x, z]) => createRaisedFloor(x, z, FIRST_FLOOR)),
    ];
}
