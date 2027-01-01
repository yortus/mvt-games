import { ATRIUM_NORTH_Z, ATRIUM_RADIUS, BALCONY_WIDTH, END_LENGTH, NORTH_END } from './atrium-frames';
import { type Block, createBlock, type Extent } from './block';
import { LOWER_FLOOR, SOUTH, WALL_THICKNESS } from './constants';
import { createFloor, createSlab } from './furniture';
import { LOWER_HALL_NORTH_Z } from './glass-floor-plan';
import { createPassage } from './passage';
import type { RoomId, RoomPlan, WalkingSurface } from './room-plan';
import { OPEN_LENGTH, PANEL_HEIGHT, WEST_FOOT } from './staircase-plan';
import { createWall } from './wall';

// The stairs from the atrium down to the Lower Hall. They curve down right
// under the west flight of the grand staircase, at the same slope, so the
// same height stays clear over them all the way. At their foot, below the
// Night Room's doorway, a landing leads south into the hall. As in the grand
// staircase, x runs along the wall, from the top of the west flight.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['lower-stairs'];
const ACROSS: Extent = [0, BALCONY_WIDTH];
const STEPS_IN_FLIGHT = 32;
/** Where the landing stops, past the way into the hall. */
const LANDING_END = END_LENGTH / 2 + 1.95;
/** The wall's foot, below the floor. */
const FOOT = LOWER_FLOOR - 0.3;

const LOWER_FLIGHT: WalkingSurface = { ...createFloor([0, WEST_FOOT], ACROSS, 0, NORTH_END), eastRise: LOWER_FLOOR };

/** The hole in the atrium's floor, along the wall and across from it. The grand staircase's solid part covers the rest of the flight. */
export const STAIR_HOLE: { readonly along: Extent; readonly across: Extent } = { along: [0, OPEN_LENGTH], across: ACROSS };
/** How far the stairs' inner wall is from the middle of the atrium's round end, on the landing's side of it. */
const INNER_WALL_RADIUS = ATRIUM_RADIUS - BALCONY_WIDTH;
/** The way from the landing into the hall. Both of its ends are round walls, so it starts and stops a little way inside them. */
const WAY_HALF_WIDTH = 1;
const WAY_CEILING = LOWER_FLOOR + 2.9;
const WAY_Z: Extent = [ATRIUM_NORTH_Z - INNER_WALL_RADIUS + 0.2, LOWER_HALL_NORTH_Z];
const way = createPassage({
    rooms: ROOMS, width: 2 * WAY_HALF_WIDTH, floor: LOWER_FLOOR, ceiling: WAY_CEILING, floorLook: 'stone',
    parts: [{ frame: { x: WAY_HALF_WIDTH, z: WAY_Z[0], turn: SOUTH }, length: WAY_Z[1] - WAY_Z[0] }],
});
const WAY_SILL: readonly [Extent, Extent] = [[-WAY_HALF_WIDTH, WAY_HALF_WIDTH], [WAY_Z[0] - 0.25, WAY_Z[0]]];

export const LOWER_STAIRS_PLAN: RoomPlan = {
    room: {
        id: 'lower-stairs',
        // Its top is in the atrium, and sees through every doorway there
        visibleRooms: ['lower-stairs', 'lower-hall', 'atrium', 'entrance', 'chaos-corridor', 'mathematics-corridor', 'night-corridor', 'logic-corridor', 'painting-corridor', 'film-corridor', 'illusions-corridor', 'machines-corridor'],
    },
    blocks: [
        ...createSteps(), ...createWalls(), ...createBalustrade(), ...way.blocks,
        createSlab('stone', ROOMS, ...WAY_SILL, LOWER_FLOOR - 0.001),
    ],
    walkingSurfaces: [
        LOWER_FLIGHT,
        createFloor([WEST_FOOT, LANDING_END], ACROSS, LOWER_FLOOR, NORTH_END),
        ...way.walkingSurfaces,
        createFloor(...WAY_SILL, LOWER_FLOOR),
    ],
    doorways: [],
    // The hall's lamps light it
    lamps: [],
    ceilingPanels: [],
    plants: [],
    artworks: [],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSteps(): Block[] {
    const run = WEST_FOOT / STEPS_IN_FLIGHT;
    const rise = -LOWER_FLOOR / STEPS_IN_FLIGHT;
    return [
        ...Array.from({ length: STEPS_IN_FLIGHT }, (_, i) => {
            const top = -(i + 1) * rise;
            return createBlock({ look: 'stone', rooms: ROOMS, frame: NORTH_END, x: [i * run, (i + 1) * run], y: [top - 0.3, top], z: ACROSS, isPassable: true });
        }),
        createSlab('stone', ROOMS, [WEST_FOOT, LANDING_END], ACROSS, LOWER_FLOOR, NORTH_END),
        // The ceiling, under the grand staircase and the atrium's floor
        createBlock({ look: 'plaster', rooms: ROOMS, frame: NORTH_END, x: [OPEN_LENGTH, LANDING_END], y: [-0.5, -0.301], z: ACROSS, isPassable: true }),
    ];
}

function createWalls(): Block[] {
    const middle = END_LENGTH / 2;
    // The wall's own length is measured on the outer circle
    const half = ATRIUM_RADIUS * Math.asin(WAY_HALF_WIDTH / INNER_WALL_RADIUS);
    const landing: Extent = [WEST_FOOT, LANDING_END];
    return [
        ...createWall({
            rooms: ROOMS, frame: NORTH_END, axis: 'x', along: [0, LANDING_END + WALL_THICKNESS], lowSide: -WALL_THICKNESS, y: [FOOT, 0],
            // Past the hole, its top is just under the floor that covers it, which shows in the doorway to the Night Room
            openings: [{ along: [OPEN_LENGTH, LANDING_END + WALL_THICKNESS], y: [-0.01, 0] }],
            skirtings: [{ side: 'high', floor: LOWER_FLOOR, along: landing }],
        }),
        ...createWall({
            rooms: ROOMS, frame: NORTH_END, axis: 'x', along: [0, LANDING_END + WALL_THICKNESS], lowSide: BALCONY_WIDTH, y: [FOOT, -0.3],
            openings: [{ along: [middle - half, middle + half], y: [FOOT, WAY_CEILING] }], skirtings: [{ side: 'low', floor: LOWER_FLOOR, along: landing }],
        }),
        // Across the end of the landing
        createBlock({ look: 'plaster', rooms: ROOMS, frame: NORTH_END, x: [LANDING_END, LANDING_END + WALL_THICKNESS], y: [FOOT, -0.3], z: ACROSS }),
    ];
}

/** Creates a glass panel with a steel handrail round the open side of the hole, and a handrail that goes down with the stairs along the wall. */
function createBalustrade(): Block[] {
    const rail: Extent = [PANEL_HEIGHT, PANEL_HEIGHT + 0.05];
    return [
        createBlock({ look: 'glass', rooms: ROOMS, frame: NORTH_END, x: STAIR_HOLE.along, y: [0, PANEL_HEIGHT], z: [BALCONY_WIDTH + 0.02, BALCONY_WIDTH + 0.05] }),
        createBlock({ look: 'steel', rooms: ROOMS, frame: NORTH_END, x: STAIR_HOLE.along, y: rail, z: [BALCONY_WIDTH + 0.005, BALCONY_WIDTH + 0.065], isPassable: true }),
        createBlock({ look: 'steel', rooms: ROOMS, frame: NORTH_END, x: [0, WEST_FOOT], y: [0.92, 0.97], z: [0.04, 0.09], eastRise: LOWER_FLOOR, isPassable: true }),
    ];
}
