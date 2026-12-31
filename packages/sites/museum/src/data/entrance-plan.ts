import { MAP, TICKET_MACHINE } from '../fittings';
import { ENTRANCE_HALF_WIDTH, ENTRANCE_HEIGHT } from './atrium-plan';
import { type Block, createBlock, type Extent } from './block';
import { NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import type { Frame } from './frame';
import { createBench, createFloor, createPlantBlock } from './furniture';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { createWall } from './wall';

// The entrance is a low hall on the south side of the atrium, with a bowed
// front that is all glass. The visitor comes in through the doors in the
// middle of it, with the curved desk and the museum's name to the right, and
// the staircase straight ahead through a wide opening. The hall is low so
// that the atrium feels tall. The way down to the lower floor is on the right
// too, nearer the doors than the desk is.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['entrance'];
const HALF_WIDTH = 6;
/** The face of its north wall, which stands just south of the atrium's round end. */
export const ENTRANCE_NORTH_Z = 10.35;
/** Where its side walls stop, and the glass front starts. */
export const ENTRANCE_SOUTH_Z = 15.85;
const CEILING = 3.6;
const FRONT_RADIUS = 8;
/** The glass front bends round this from its east end to its west one. */
const FRONT: Frame = {
    x: 0, z: ENTRANCE_SOUTH_Z - Math.sqrt(FRONT_RADIUS ** 2 - HALF_WIDTH ** 2), turn: Math.acos(HALF_WIDTH / FRONT_RADIUS), radius: FRONT_RADIUS,
};
const FRONT_LENGTH = (Math.PI - 2 * FRONT.turn) * FRONT_RADIUS;
const PLANTS: readonly FloorSpot[] = [{ x: -5.45, z: 15.6, floor: 0 }, { x: 5.45, z: 15.85, floor: 0 }];

/** The way down to the Illusions gallery. The visitor starts beside it and facing past it, so a line over the way in to the atrium points to it. */
export const ILLUSIONS_DOORWAY: Doorway = createDoorway({ gallery: 'Illusions', rooms: ROOMS, x: HALF_WIDTH, z: 14.1, facing: WEST });

/** The middle of the circle that the desk bends round, and how far out its front is. */
const DESK: Frame = { x: 3.8, z: 10, turn: 0.42, radius: 2.15 };
const DESK_LENGTH = (Math.PI - 2 * DESK.turn) * 2.15;
/** The ticket machine: its middle, and its front, on the desk. The visitor sees it from where they start. */
const MACHINE_X = 2.95;
const MACHINE_Z = 11.9;

/** Where the visitor starts, just inside the doors, facing the staircase. */
export const START = { x: 0, z: 16.9, floor: 0, heading: NORTH } as const;
/** The museum's name, by the middle of its first line, on the wall behind the desk. */
export const NAME_SIGN = { x: 3.95, y: 2.85, z: ENTRANCE_NORTH_Z, facing: SOUTH } as const;

export const ENTRANCE_PLAN: RoomPlan = {
    room: {
        id: 'entrance',
        visibleRooms: ['entrance', 'atrium', 'chaos-corridor', 'mathematics-corridor', 'nature-corridor', 'painting-corridor', 'night-corridor', 'film-corridor', 'illusions-corridor', 'lower-stairs'],
    },
    blocks: [
        ...createWalls(),
        ...createGlassFront(),
        ...createDoorwayBlocks(ILLUSIONS_DOORWAY),
        ...createSlabs('stone', -0.3, 0),
        ...createSlabs('plaster', CEILING, CEILING + 0.2),
        // Through the opening from the atrium, just below its own floor
        createBlock({ look: 'stone', rooms: ROOMS, x: [-ENTRANCE_HALF_WIDTH, ENTRANCE_HALF_WIDTH], y: [-0.3, -0.001], z: [9.55, ENTRANCE_NORTH_Z], isPassable: true }),
        // The path up to the doors
        createBlock({ look: 'stone', rooms: ROOMS, x: [-2.4, 2.4], y: [-0.3, -0.002], z: [18, 60], isPassable: true }),
        // The Logic gallery stands out over the path, on pillars. This is its underside
        createBlock({ look: 'plaster', rooms: ROOMS, x: [-10.5, 10.5], y: [4.5, 4.7], z: [ENTRANCE_SOUTH_Z, 24.3], isPassable: true }),
        ...[-9.6, -3.4, 3.4, 9.6].map((x) => createBlock({ look: 'stone', rooms: ROOMS, x: [x - 0.22, x + 0.22], y: [0, 4.5], z: [23.5, 23.94] })),
        // The desk
        createBlock({ look: 'timber', rooms: ROOMS, frame: DESK, x: [0, DESK_LENGTH], y: [0, 1], z: [0, 0.5] }),
        createBlock({ look: 'stone', rooms: ROOMS, frame: DESK, x: [-0.05, DESK_LENGTH + 0.05], y: [1, 1.06], z: [-0.1, 0.62] }),
        // What holds the ticket machine up
        createBlock({ look: 'timber', rooms: ROOMS, x: [MACHINE_X - 0.26, MACHINE_X + 0.26], y: [1.06, 1.78], z: [MACHINE_Z - 0.28, MACHINE_Z] }),
        ...createBench(ROOMS, { x: -5.5, z: 13.2, floor: 0 }, 'z'),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        createFloor([-HALF_WIDTH, HALF_WIDTH], [ENTRANCE_NORTH_Z - WALL_THICKNESS, ENTRANCE_SOUTH_Z], 0),
        createFloor([-ENTRANCE_HALF_WIDTH, ENTRANCE_HALF_WIDTH], [9.55, ENTRANCE_NORTH_Z], 0),
        createFloor([0, FRONT_LENGTH], [0, 4], 0, FRONT),
    ],
    doorways: [ILLUSIONS_DOORWAY],
    lamps: [
        { x: -3.4, y: 2.7, z: 13.2, intensity: 7, range: 6.5 },
        { x: 3.4, y: 2.7, z: 13, intensity: 7, range: 6.5 },
        { x: 0, y: 2.7, z: 15.8, intensity: 6, range: 6 },
    ],
    // Lines of light that follow the front
    ceilingPanels: [],
    plants: PLANTS,
    directions: [{ text: 'Illusions, downstairs \u2192', size: 0.2, x: 0, y: 3.3, z: ENTRANCE_NORTH_Z, facing: SOUTH }],
    // Not artworks, but they hang and work just as an artwork does
    artworks: [
        { artwork: MAP, x: -4.5, z: ENTRANCE_NORTH_Z, floor: 0, ceiling: CEILING, facing: SOUTH, pictureHeight: 1.6 },
        {
            artwork: TICKET_MACHINE, x: MACHINE_X, z: MACHINE_Z, floor: 0, ceiling: CEILING, facing: SOUTH, middleHeight: 1.42, pictureHeight: 0.54, hasColumn: false,
        },
    ],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates a slab as big as the whole hall: a square part, and a round one that reaches out to the glass, a hair further in so that the two never flicker. */
function createSlabs(look: 'stone' | 'plaster', bottom: number, top: number): Block[] {
    return [
        createBlock({ look, rooms: ROOMS, x: [-HALF_WIDTH - WALL_THICKNESS, HALF_WIDTH + WALL_THICKNESS], y: [bottom, top], z: [ENTRANCE_NORTH_Z, ENTRANCE_SOUTH_Z], isPassable: true }),
        createBlock({ look, rooms: ROOMS, frame: FRONT, x: [0, FRONT_LENGTH], y: [bottom + 0.001, top - 0.001], z: [-0.2, 4], isPassable: true }),
    ];
}

function createWalls(): Block[] {
    const y: Extent = [0, CEILING + 0.2];
    const side: Extent = [ENTRANCE_NORTH_Z, ENTRANCE_SOUTH_Z];
    const lowSide = ENTRANCE_NORTH_Z - WALL_THICKNESS;
    return [
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: -HALF_WIDTH - WALL_THICKNESS, y, skirtings: [{ side: 'high', floor: 0 }] }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: side, lowSide: HALF_WIDTH, y, openings: [createDoorwayOpening(ILLUSIONS_DOORWAY)], skirtings: [{ side: 'low', floor: 0 }] }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [-HALF_WIDTH - WALL_THICKNESS, HALF_WIDTH + WALL_THICKNESS], lowSide, y,
            openings: [{ along: [-ENTRANCE_HALF_WIDTH, ENTRANCE_HALF_WIDTH], y: [-0.3, ENTRANCE_HEIGHT] }], skirtings: [{ side: 'high', floor: 0, along: [-HALF_WIDTH, HALF_WIDTH] }],
        }),
        // What fills the gap between that wall, which is straight, and the atrium's, which is round: on each side of the opening, and over it
        ...[-1, 1].flatMap((sideOf) => [
            createBlock({ look: 'plaster', rooms: ['entrance', 'atrium'], x: sort(sideOf * ENTRANCE_HALF_WIDTH, sideOf * 3), y: [0, ENTRANCE_HEIGHT], z: [9.7, lowSide + 0.01] }),
            createBlock({ look: 'plaster', rooms: ['entrance', 'atrium'], x: sort(sideOf * 1.2, sideOf * 3), y: [ENTRANCE_HEIGHT, ENTRANCE_HEIGHT + 0.5], z: [9.92, lowSide + 0.01] }),
        ]),
    ];
}

function sort(a: number, b: number): Extent {
    return [Math.min(a, b), Math.max(a, b)];
}

/** Creates the glass front, with steel frames round its panes, and the doors in the middle of it. */
function createGlassFront(): Block[] {
    const z: Extent = [-0.05, 0.05];
    const count = 10;
    const pane = FRONT_LENGTH / count;
    const createBar = (x: Extent, y: Extent): Block => createBlock({ look: 'steel', rooms: ROOMS, frame: FRONT, x, y, z });
    const mullions = Array.from({ length: count + 1 }, (_, i) => i * pane);
    return [
        createBlock({ look: 'glass', rooms: ROOMS, frame: FRONT, x: [0, FRONT_LENGTH], y: [0, CEILING], z: [-0.015, 0.015] }),
        ...mullions.map((x) => createBar([x - 0.035, x + 0.035], [0, CEILING])),
        // The two panes in the middle are the doors, which have a bar in the middle of each side
        ...[4.5, 5.5].map((i) => createBar([i * pane - 0.02, i * pane + 0.02], [0, 2.5])),
        ...[0.04, 2.5, CEILING - 0.04].map((y) => createBar([0, FRONT_LENGTH], [y - 0.04, y + 0.04])),
        createBar([4 * pane + 0.1, 6 * pane - 0.1], [1.03, 1.07]),
        // Two lines of light in the ceiling, that follow the glass
        ...[[1.1, 1.26], [3.2, 3.36]].map(([from, to]) => createBlock({
            look: 'glow', rooms: ROOMS, frame: FRONT, x: [1, FRONT_LENGTH - 1], y: [CEILING - 0.012, CEILING], z: [from, to], isPassable: true,
        })),
    ];
}
