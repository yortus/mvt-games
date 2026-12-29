import { MAP, TICKET_MACHINE } from '../fittings';
import { type Block, createBlock, type Extent } from './block';
import { NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createBench, createFloor, createPlantBlock } from './furniture';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { createWall, type WallOpening } from './wall';

// The entrance is a low hall on the south side of the atrium. The visitor
// comes in through glass doors, with the desk and the museum's name to the
// right, and the staircase straight ahead through a wide opening. The hall is
// low so that the atrium feels tall. The way down to the lower floor is on
// the right too, nearer the doors than the desk is.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['entrance'];
const HALF_WIDTH = 6;
const NORTH_Z = 10.3;
const SOUTH_Z = 16.8;
const CEILING = 3.6;
const DOORS: WallOpening = { along: [-2, 2], y: [0, 3] };
const WINDOWS: readonly WallOpening[] = [{ along: [-5.2, -3], y: [0.7, 3] }, { along: [3, 5.2], y: [0.7, 3] }];
const PLANTS: readonly FloorSpot[] = [{ x: -5.4, z: 16.2, floor: 0 }, { x: 5.4, z: 16.2, floor: 0 }];

/** The way down to the Seeing gallery. The visitor starts beside it and facing past it, so a line over the way in to the atrium points to it. */
export const SEEING_DOORWAY: Doorway = createDoorway({ gallery: 'Seeing', rooms: ROOMS, x: HALF_WIDTH, z: 14.3, facing: WEST });

/** The ticket machine: its middle, and its front, on the desk. The visitor sees it from where they start. */
const MACHINE_X = 2.95;
const MACHINE_Z = 11.9;

/** Where the visitor starts, just inside the doors, facing the staircase. */
export const START = { x: 0, z: 15.8, floor: 0, heading: NORTH } as const;
/** The museum's name, by the middle of its first line, on the wall behind the desk. */
export const NAME_SIGN = { x: 3.95, y: 2.85, z: NORTH_Z, facing: SOUTH } as const;

export const ENTRANCE_PLAN: RoomPlan = {
    room: {
        id: 'entrance', minX: -HALF_WIDTH - WALL_THICKNESS, maxX: HALF_WIDTH + WALL_THICKNESS, minY: -1, maxY: 4, minZ: NORTH_Z - 0.15, maxZ: SOUTH_Z + WALL_THICKNESS,
        visibleRooms: ['entrance', 'atrium', 'chaos-corridor', 'mathematics-corridor', 'nature-corridor', 'painting-corridor', 'night-corridor', 'film-corridor', 'seeing-corridor'],
    },
    blocks: [
        ...createWalls(),
        ...createGlazing(),
        ...createDoorwayBlocks(SEEING_DOORWAY),
        createBlock({ look: 'stone', rooms: ROOMS, x: [-HALF_WIDTH, HALF_WIDTH], y: [-0.3, 0], z: [NORTH_Z, SOUTH_Z + WALL_THICKNESS], isPassable: true }),
        createBlock({
            look: 'plaster', rooms: ROOMS, x: [-HALF_WIDTH, HALF_WIDTH], y: [CEILING, CEILING + 0.2], z: [NORTH_Z, SOUTH_Z + WALL_THICKNESS], isPassable: true,
        }),
        // The path up to the doors
        createBlock({ look: 'stone', rooms: ROOMS, x: [-2.4, 2.4], y: [-0.3, 0], z: [SOUTH_Z + WALL_THICKNESS, 60], isPassable: true }),
        // The Logic gallery stands out over the path, on pillars. This is its underside
        createBlock({ look: 'plaster', rooms: ROOMS, x: [-10.5, 10.5], y: [4.5, 4.7], z: [SOUTH_Z + WALL_THICKNESS, 24.3], isPassable: true }),
        ...[-9.6, -3.4, 3.4, 9.6].map((x) => createBlock({ look: 'stone', rooms: ROOMS, x: [x - 0.22, x + 0.22], y: [0, 4.5], z: [23.5, 23.94] })),
        // The desk
        createBlock({ look: 'timber', rooms: ROOMS, x: [2.55, 5.05], y: [0, 1], z: [11.6, 12.1] }),
        createBlock({ look: 'stone', rooms: ROOMS, x: [2.45, 5.15], y: [1, 1.06], z: [11.5, 12.25] }),
        // What holds the ticket machine up
        createBlock({ look: 'timber', rooms: ROOMS, x: [MACHINE_X - 0.26, MACHINE_X + 0.26], y: [1.06, 1.78], z: [MACHINE_Z - 0.28, MACHINE_Z] }),
        ...createBench(ROOMS, { x: -5.5, z: 13.4, floor: 0 }, 'z'),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [createFloor([-HALF_WIDTH, HALF_WIDTH], [NORTH_Z - WALL_THICKNESS, SOUTH_Z], 0)],
    doorways: [SEEING_DOORWAY],
    lamps: [
        { x: -3.4, y: 2.7, z: 13.4, intensity: 7, range: 6.5 },
        { x: 3.4, y: 2.7, z: 12.6, intensity: 7, range: 6.5 },
        { x: 0, y: 2.7, z: 14.6, intensity: 6, range: 6 },
    ],
    ceilingPanels: [-3.6, 0, 3.6].flatMap((x) => [12.2, 15].map((z) => ({ x, z, ceiling: CEILING, sizeX: 1.8, sizeZ: 0.5 }))),
    plants: PLANTS,
    directions: [{ text: 'Seeing, downstairs \u2192', size: 0.2, x: 0, y: 3.3, z: NORTH_Z, facing: SOUTH }],
    // Not artworks, but they hang and work just as an artwork does
    artworks: [
        { artwork: MAP, x: -4.5, z: NORTH_Z, floor: 0, ceiling: CEILING, facing: SOUTH, pictureHeight: 1.6 },
        {
            artwork: TICKET_MACHINE, x: MACHINE_X, z: MACHINE_Z, floor: 0, ceiling: CEILING, facing: SOUTH, middleHeight: 1.42, pictureHeight: 0.54, hasColumn: false,
        },
    ],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createWalls(): Block[] {
    const y: Extent = [0, CEILING + 0.2];
    const side: Extent = [NORTH_Z, SOUTH_Z + WALL_THICKNESS];
    return [
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: -HALF_WIDTH - WALL_THICKNESS, y, skirtings: [{ side: 'high', floor: 0 }] }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: HALF_WIDTH, y, openings: [createDoorwayOpening(SEEING_DOORWAY)], skirtings: [{ side: 'low', floor: 0 }] }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [-HALF_WIDTH, HALF_WIDTH], lowSide: SOUTH_Z, y, openings: [DOORS, ...WINDOWS], skirtings: [{ side: 'low', floor: 0 }],
        }),
    ];
}

/** Creates the glass doors, with a steel frame round each. */
function createGlazing(): Block[] {
    const z: Extent = [SOUTH_Z + 0.1, SOUTH_Z + 0.2];
    return [
        createBlock({ look: 'glass', rooms: ROOMS, x: DOORS.along, y: DOORS.y, z: [SOUTH_Z + 0.13, SOUTH_Z + 0.17] }),
        ...[-1.95, -1, 0, 1, 1.95].map((x) => createBlock({ look: 'steel', rooms: ROOMS, x: [x - 0.04, x + 0.04], y: DOORS.y, z })),
        ...[0.04, 2.5, 2.96].map((y) => createBlock({ look: 'steel', rooms: ROOMS, x: DOORS.along, y: [y - 0.04, y + 0.04], z })),
        ...WINDOWS.map(({ along, y }) => createBlock({ look: 'steel', rooms: ROOMS, x: [(along[0] + along[1]) / 2 - 0.03, (along[0] + along[1]) / 2 + 0.03], y, z })),
    ];
}
