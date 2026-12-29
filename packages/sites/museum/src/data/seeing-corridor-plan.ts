import type { VisitorPlace } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { EAST, LOWER_FLOOR, WALL_THICKNESS } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { SEEING_DOORWAY } from './entrance-plan';
import { createBench, createFloor, createPlantBlock, createPlinth } from './furniture';
import type { FloorSpot, RoomId, RoomPlan, WalkingSurface } from './room-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall, type WallOpening } from './wall';

// The way down to the Seeing gallery, east of the entrance hall. From a
// lobby beside the hall, one flight goes down south to a landing under a
// window, and a second one comes back north, below the lobby. It arrives in a
// hall below the ground with two sculptures, and the gallery is on the left.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['seeing-corridor'];
const WEST_X = 6.3;
const EAST_X = 10.1;
const LOBBY_NORTH_Z = 12.7;
/** Where both flights have their north end: the edge of the lobby, and the foot of the stairs right below it. */
const STAIRS_NORTH_Z = 15.6;
const STAIRS_SOUTH_Z = 20.7;
const LANDING_SOUTH_Z = 22.7;
const LANDING = LOWER_FLOOR / 2;
const STEPS_IN_FLIGHT = 16;
const HALL_NORTH_Z = 4.9;
/** The wall between the two flights. */
const SPINE: Extent = [8.1, 8.3];
const CEILING = 3.2;
const TOP = CEILING + CEILING_THICKNESS;
const HALL_CEILING = LOWER_FLOOR + 3.4;
/** Where the entrance hall's own wall stops, which is the rest of the west wall. */
const ENTRANCE_SOUTH_Z = 17.1;
const WINDOW: WallOpening = { along: [7.1, 9.3], y: [0.4, 2.7] };

/** The impossible triangle, and where to stand to see it join up. */
export const IMPOSSIBLE_TRIANGLE_SPOT: FloorSpot = { x: 8.45, z: 6.3, floor: LOWER_FLOOR };
export const IMPOSSIBLE_TRIANGLE_VIEWPOINT: VisitorPlace = {
    x: 7.6, z: 10.9, floor: LOWER_FLOOR, heading: Math.atan2(IMPOSSIBLE_TRIANGLE_SPOT.z - 10.9, IMPOSSIBLE_TRIANGLE_SPOT.x - 7.6),
};
/** The block with two shadows, in the corner beside the stairs, with a wall on two sides of it. */
export const TWO_SHADOWS_SPOT: FloorSpot = { x: 9.15, z: 14.35, floor: LOWER_FLOOR };
/** The walls that its shadows fall on, by the coordinate that each wall's face is at. */
export const TWO_SHADOWS_WALLS = { eastX: EAST_X, southZ: STAIRS_NORTH_Z } as const;

/** The gallery's own doorway, on the left. */
export const SEEING_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Seeing', rooms: ROOMS, x: WEST_X, z: 10, floor: LOWER_FLOOR, facing: EAST, width: 1.8, height: 2.4,
});
const PLANTS: readonly FloorSpot[] = [{ x: EAST_X - 0.4, z: LOBBY_NORTH_Z + 0.4, floor: 0 }];

export const SEEING_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'seeing-corridor', minX: WEST_X - 0.15, maxX: EAST_X + WALL_THICKNESS, minY: LOWER_FLOOR - 1, maxY: 4,
        minZ: HALL_NORTH_Z - WALL_THICKNESS, maxZ: LANDING_SOUTH_Z + WALL_THICKNESS,
        visibleRooms: ['seeing-corridor', 'seeing-gallery', 'entrance', 'atrium', 'chaos-corridor'],
    },
    blocks: [
        ...createWalls(),
        ...createStairs(),
        ...createWindowBars(),
        createSlab([WEST_X, EAST_X], [LOBBY_NORTH_Z, STAIRS_NORTH_Z], 0),
        // The floor reaches through the doorway from the entrance hall
        createSlab([WEST_X - WALL_THICKNESS, WEST_X], createDoorwayOpening(SEEING_DOORWAY).along, 0),
        createSlab([WEST_X, EAST_X], [STAIRS_SOUTH_Z, LANDING_SOUTH_Z], LANDING),
        createSlab([WEST_X, EAST_X], [HALL_NORTH_Z, STAIRS_NORTH_Z], LOWER_FLOOR),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [LOBBY_NORTH_Z, LANDING_SOUTH_Z], ceiling: CEILING }),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [HALL_NORTH_Z, STAIRS_NORTH_Z], ceiling: HALL_CEILING }),
        ...createDoorwayBlocks({ ...SEEING_DOORWAY, rooms: ROOMS, x: WEST_X, facing: EAST }),
        ...createDoorwayBlocks(SEEING_GALLERY_DOORWAY),
        ...[IMPOSSIBLE_TRIANGLE_SPOT, TWO_SHADOWS_SPOT].map((spot) => createPlinth(ROOMS, spot)),
        ...createBench(ROOMS, { x: EAST_X - 0.35, z: 10.4, floor: LOWER_FLOOR }, 'z'),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        createFloor([WEST_X - WALL_THICKNESS, EAST_X], [LOBBY_NORTH_Z, STAIRS_NORTH_Z], 0),
        createFlight([SPINE[0], EAST_X], 0),
        createFloor([WEST_X, EAST_X], [STAIRS_SOUTH_Z, LANDING_SOUTH_Z], LANDING),
        createFlight([WEST_X, SPINE[0]], LOWER_FLOOR),
        // Through the doorway into the gallery
        createFloor([WEST_X - WALL_THICKNESS, EAST_X], [HALL_NORTH_Z, STAIRS_NORTH_Z], LOWER_FLOOR),
    ],
    doorways: [SEEING_GALLERY_DOORWAY],
    lamps: [
        { x: 8.2, y: 2.2, z: 16.8, intensity: 9, range: 9 },
        { x: 7.6, y: LOWER_FLOOR + 2.6, z: 13.2, intensity: 5, range: 6 },
        { x: 8, y: LOWER_FLOOR + 2.7, z: 8.2, intensity: 6, range: 7 },
    ],
    ceilingPanels: [
        { x: 8.2, z: 14.2, ceiling: CEILING, sizeX: 1.8, sizeZ: 0.5 },
        { x: 8.2, z: 18.6, ceiling: CEILING, sizeX: 1.8, sizeZ: 0.5 },
        { x: 7.6, z: 13.2, ceiling: HALL_CEILING, sizeX: 0.5, sizeZ: 1.8 },
        { x: 7.6, z: 8.2, ceiling: HALL_CEILING, sizeX: 0.5, sizeZ: 1.8 },
    ],
    plants: PLANTS,
    artworks: [],
    viewpoints: [IMPOSSIBLE_TRIANGLE_VIEWPOINT],
    wallTexts: [{
        title: 'Seeing',
        text: 'The eye takes in patches of light, and the brain works out what they are most likely to be. It is quick and usually right. The works in this gallery are among the pictures that it gets wrong, and many were first made by scientists who wanted to know why. Two of them, here and in the gallery, have footprints on the floor to stand on. Some works move in ways that can cause dizziness. Those can be slowed or stopped with the controls beside them.',
        x: WEST_X, y: LOWER_FLOOR + 1.62, z: 13.3, facing: EAST, width: 1.5,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates half of the way down, by its height at the north end. Both flights have the landing at the south end. */
function createFlight(x: Extent, northHeight: number): WalkingSurface {
    return { minX: x[0], maxX: x[1], minZ: STAIRS_NORTH_Z, maxZ: STAIRS_SOUTH_Z, northHeight, southHeight: LANDING };
}

function createSlab(x: Extent, z: Extent, floor: number): Block {
    return createBlock({ look: 'stone', rooms: ROOMS, x, y: [floor - 0.3, floor], z, isPassable: true });
}

function createStairs(): Block[] {
    const run = (STAIRS_SOUTH_Z - STAIRS_NORTH_Z) / STEPS_IN_FLIGHT;
    const rise = -LANDING / STEPS_IN_FLIGHT;
    const blocks: Block[] = [];
    for (let i = 0; i < STEPS_IN_FLIGHT; i++) {
        const north = STAIRS_NORTH_Z + i * run;
        const top = -(i + 1) * rise;
        blocks.push(createBlock({ look: 'stone', rooms: ROOMS, x: [SPINE[1], EAST_X], y: [top - 0.3, top], z: [north, north + run], isPassable: true }));
        // The second flight climbs south from the hall, and is solid down to its floor
        const secondTop = LOWER_FLOOR + i * rise;
        if (i > 0) blocks.push(createBlock({ look: 'stone', rooms: ROOMS, x: [WEST_X, SPINE[0]], y: [LOWER_FLOOR - 0.3, secondTop], z: [north, north + run], isPassable: true }));
    }
    const flightZ: Extent = [STAIRS_NORTH_Z, STAIRS_SOUTH_Z];
    const createHandrail = (x: Extent, northHeight: number): Block => createBlock({
        look: 'steel', rooms: ROOMS, x, y: [northHeight + 0.92, northHeight + 0.97], z: flightZ, southRise: LANDING - northHeight, isPassable: true,
    });
    blocks.push(
        // The foot of the second flight, level with the hall
        createBlock({ look: 'stone', rooms: ROOMS, x: [WEST_X, SPINE[0]], y: [LOWER_FLOOR - 0.3, LOWER_FLOOR], z: [STAIRS_NORTH_Z, STAIRS_NORTH_Z + run], isPassable: true }),
        createBlock({ look: 'plaster', rooms: ROOMS, x: SPINE, y: [LOWER_FLOOR, 1.02], z: flightZ }),
        createBlock({ look: 'timber', rooms: ROOMS, x: [SPINE[0] - 0.03, SPINE[1] + 0.03], y: [1.02, 1.07], z: flightZ, isPassable: true }),
        createHandrail([EAST_X - 0.09, EAST_X - 0.04], 0),
        createHandrail([WEST_X + 0.04, WEST_X + 0.09], LOWER_FLOOR),
        // Along the edge of the lobby, over the second flight
        createBlock({ look: 'glass', rooms: ROOMS, x: [WEST_X, SPINE[0]], y: [-0.1, 1.02], z: [STAIRS_NORTH_Z - 0.06, STAIRS_NORTH_Z - 0.03] }),
        createBlock({ look: 'timber', rooms: ROOMS, x: [WEST_X, SPINE[0]], y: [1.02, 1.07], z: [STAIRS_NORTH_Z - 0.09, STAIRS_NORTH_Z], isPassable: true }),
        // Between the lobby's floor and the hall's ceiling, and below the first flight
        createBlock({ look: 'plaster', rooms: ROOMS, x: [WEST_X, SPINE[0]], y: [HALL_CEILING, -0.3], z: [STAIRS_NORTH_Z - 0.2, STAIRS_NORTH_Z] }),
        createBlock({ look: 'plaster', rooms: ROOMS, x: [SPINE[1], EAST_X], y: [LOWER_FLOOR, -0.4], z: [STAIRS_NORTH_Z, STAIRS_NORTH_Z + 0.2] }),
    );
    return blocks;
}

function createWalls(): Block[] {
    const across: Extent = [WEST_X, EAST_X];
    const southEnd = LANDING_SOUTH_Z + WALL_THICKNESS;
    const hallSkirting: Extent = [HALL_NORTH_Z, STAIRS_NORTH_Z];
    return [
        // The lobby and the stairs, above the ground
        ...createWall({
            rooms: ROOMS, axis: 'x', along: across, lowSide: LOBBY_NORTH_Z - WALL_THICKNESS, y: [-0.3, TOP], skirtings: [{ side: 'high', floor: 0 }],
        }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: [ENTRANCE_SOUTH_Z, southEnd], lowSide: WEST_X - WALL_THICKNESS, y: [0, TOP] }),
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [LOBBY_NORTH_Z - WALL_THICKNESS, southEnd], lowSide: EAST_X, y: [0, TOP],
            skirtings: [{ side: 'low', floor: 0, along: [LOBBY_NORTH_Z, STAIRS_NORTH_Z] }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: across, lowSide: LANDING_SOUTH_Z, y: [LANDING, TOP], openings: [WINDOW], skirtings: [{ side: 'low', floor: LANDING }],
        }),
        // Below the ground. The gallery is on the other side of the first one
        ...createWall({
            rooms: ['seeing-corridor', 'seeing-gallery'], axis: 'z', along: [HALL_NORTH_Z - WALL_THICKNESS, southEnd], lowSide: WEST_X - WALL_THICKNESS, y: [LOWER_FLOOR, 0],
            openings: [createDoorwayOpening(SEEING_GALLERY_DOORWAY)], skirtings: [{ side: 'high', floor: LOWER_FLOOR, along: hallSkirting }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [HALL_NORTH_Z - WALL_THICKNESS, southEnd], lowSide: EAST_X, y: [LOWER_FLOOR, 0],
            skirtings: [{ side: 'low', floor: LOWER_FLOOR, along: hallSkirting }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: across, lowSide: HALL_NORTH_Z - WALL_THICKNESS, y: [LOWER_FLOOR, HALL_CEILING + CEILING_THICKNESS],
            skirtings: [{ side: 'high', floor: LOWER_FLOOR }],
        }),
    ];
}

function createWindowBars(): Block[] {
    const z: Extent = [LANDING_SOUTH_Z + 0.12, LANDING_SOUTH_Z + 0.17];
    const middle = (WINDOW.along[0] + WINDOW.along[1]) / 2;
    return [
        createBlock({ look: 'steel', rooms: ROOMS, x: [middle - 0.025, middle + 0.025], y: WINDOW.y, z }),
        createBlock({ look: 'steel', rooms: ROOMS, x: WINDOW.along, y: [1.9, 1.95], z }),
    ];
}
