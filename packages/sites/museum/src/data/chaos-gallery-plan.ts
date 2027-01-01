import { BATIK, BURNING_SHIP, FERN, JULIA, MANDELBROT, PENDULUMS, PINWHEEL, SNOWFLAKE, TREE } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { CHAOS_CORRIDOR_END } from './chaos-corridor-plan';
import { EAST, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { type Frame, toMuseum } from './frame';
import { createFloor, createRoundBench, createRoundStand, createSlab } from './furniture';
import type { FloorSpot, GalleryPlan, RoomId } from './room-plan';
import { placeLabel } from './sculpture-label';
import { CEILING_THICKNESS } from './skylight';
import { createWall } from './wall';
import { hangInCurve, type WallSpot } from './wall-spot';

// The Chaos gallery is a spiral. Its wall starts at the doorway and winds in,
// round one half circle after another, each smaller than the last. The
// visitor walks round between the two turns of it, into the round space in
// the middle.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['chaos-gallery'];
/** The wall between the corridor and the gallery, and the line that all the half circles start and end on. */
const MOUTH_X = CHAOS_CORRIDOR_END.x;
const SPINE_X = MOUTH_X - WALL_THICKNESS;
const CEILING = 4.2;
/** How wide the way round is, and the first turn of the wall, from the south end of the line round the west. */
const WAY = 4.5;
const FIRST_RADIUS = 8.5;
const MIDDLE_Z = CHAOS_CORRIDOR_END.z - WAY / 2 + FIRST_RADIUS;
const FIRST: Frame = { x: SPINE_X, z: MIDDLE_Z, turn: Math.PI / 2, radius: FIRST_RADIUS };
/** The second, round the east, from north to south. It ends where the first one starts. */
const SECOND_RADIUS = FIRST_RADIUS - WAY / 2;
const SECOND: Frame = { x: SPINE_X, z: MIDDLE_Z + WAY / 2, turn: -Math.PI / 2, radius: SECOND_RADIUS };
/** The last, which is a hollow inside the first one. It starts where the second one does. */
const THIRD_RADIUS = FIRST_RADIUS - WAY;
const THIRD: Frame = { x: SPINE_X, z: MIDDLE_Z, turn: Math.PI / 2, radius: THIRD_RADIUS };

/** The double pendulum, which swings in the middle of the east half. */
export const PENDULUM_STAND_HEIGHT = 0.36;
export const DOUBLE_PENDULUM_SPOT: FloorSpot = { x: SPINE_X + 2.5, z: SECOND.z, floor: 0 };
const PENDULUM_STAND_RADIUS = 1.2;

const DOORWAY: Doorway = createDoorway({ gallery: 'Chaos', rooms: ['chaos-corridor'], x: MOUTH_X, z: CHAOS_CORRIDOR_END.z, facing: EAST, width: 1.8 });
const y: Extent = [0, CEILING + CEILING_THICKNESS];

const first = hang(FIRST, [{ artwork: TREE, fromLeft: 4.6 }, { artwork: SNOWFLAKE, fromLeft: 10.6 }, { artwork: BURNING_SHIP, fromLeft: 16.6 }, { artwork: FERN, fromLeft: 22.5 }]);
const second = hang(SECOND, [{ artwork: PENDULUMS, fromLeft: 3.9 }, { artwork: MANDELBROT, fromLeft: 9.8, pictureHeight: 1.7, middleHeight: 1.65 }, { artwork: JULIA, fromLeft: 15.7 }]);
const third = hang(THIRD, [{ artwork: PINWHEEL, fromLeft: 3.4, pictureHeight: 1.35 }, { artwork: BATIK, fromLeft: 9.2, pictureHeight: 1.35 }]);

export const CHAOS_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'chaos-gallery', visibleRooms: ['chaos-gallery', 'chaos-corridor', 'atrium'] },
    blocks: [
        ...createWalls(),
        ...createSlabs(),
        ...createLightLine(),
        ...createDoorwayBlocks(DOORWAY),
        ...createDoorwayBlocks({ ...DOORWAY, rooms: ROOMS, x: SPINE_X, facing: WEST }),
        ...[first, second, third].flatMap(({ panels }) => panels),
        createRoundStand(ROOMS, DOUBLE_PENDULUM_SPOT, PENDULUM_STAND_RADIUS, PENDULUM_STAND_HEIGHT),
        // Against the back of the inner wall, facing the pictures round the first turn
        ...createRoundBench(ROOMS, { x: THIRD.x, z: THIRD.z, floor: 0 }, THIRD_RADIUS + 0.85, [Math.PI - 0.55, Math.PI + 0.55]),
    ],
    walkingSurfaces: [
        createFloor([0, Math.PI * FIRST_RADIUS], [0, FIRST_RADIUS], 0, FIRST),
        createFloor([0, Math.PI * SECOND_RADIUS], [0, SECOND_RADIUS], 0, SECOND),
        createFloor([SPINE_X, MOUTH_X + 0.05], createDoorwayOpening(DOORWAY).along, 0),
    ],
    doorways: [DOORWAY],
    lamps: [
        { ...toMuseum(FIRST, 20.5, WAY / 2, { x: 0, z: 0 }), y: 3.3, intensity: 10, range: 9 },
        { ...toMuseum(FIRST, 7.5, WAY / 2, { x: 0, z: 0 }), y: 3.3, intensity: 10, range: 9 },
        { ...toMuseum(SECOND, 9.8, 2.6, { x: 0, z: 0 }), y: 3.3, intensity: 11, range: 9 },
        { x: SPINE_X - 1.2, y: 3.3, z: MIDDLE_Z, intensity: 7, range: 7 },
    ],
    ceilingPanels: [],
    plants: [],
    // In the order that the visitor comes to them
    artworks: [...first.artworks.reverse(), ...second.artworks.reverse(), ...third.artworks.reverse()],
    arrival: { x: SPINE_X - 1, z: DOORWAY.z, floor: 0, heading: WEST + 0.12 },
    middle: { x: SPINE_X - 0.8, z: MIDDLE_Z },
    sculptureLabels: [{
        title: 'Three Double Pendulums',
        text: 'The three are released together from almost the same height. The difference between one and the next is about a fortieth of a degree, too little to see. They swing as one for the first few seconds and then part company. After about forty seconds they are lifted back to the start.',
        ...placeLabel({ beside: DOUBLE_PENDULUM_SPOT, facing: WEST, reach: PENDULUM_STAND_RADIUS }),
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function hang(frame: Frame, spots: readonly WallSpot[]): ReturnType<typeof hangInCurve> {
    return hangInCurve({ spots, frame, rooms: ROOMS, look: 'plaster', floor: 0, ceiling: CEILING });
}

function createWalls(): Block[] {
    const skirtings = [{ side: 'high', floor: 0 }] as const;
    return [
        ...createWall({ rooms: ROOMS, frame: FIRST, axis: 'x', along: [0, Math.PI * FIRST_RADIUS], lowSide: -WALL_THICKNESS, y, skirtings }),
        ...createWall({ rooms: ROOMS, frame: SECOND, axis: 'x', along: [0, Math.PI * SECOND_RADIUS], lowSide: -WALL_THICKNESS, y, skirtings }),
        // The visitor walks on both sides of this one
        ...createWall({ rooms: ROOMS, frame: THIRD, axis: 'x', along: [0, Math.PI * THIRD_RADIUS], lowSide: -WALL_THICKNESS, y, skirtings: [{ side: 'low', floor: 0 }, { side: 'high', floor: 0 }] }),
        ...createWall({
            rooms: ['chaos-corridor', 'chaos-gallery'], axis: 'z', along: [MIDDLE_Z - FIRST_RADIUS - WALL_THICKNESS, MIDDLE_Z - THIRD_RADIUS - 0.05], lowSide: SPINE_X, y,
            openings: [createDoorwayOpening(DOORWAY)], skirtings: [{ side: 'low', floor: 0, along: [MIDDLE_Z - FIRST_RADIUS, MIDDLE_Z - THIRD_RADIUS - 0.05] }],
        }),
    ];
}

/** Creates the floor and the ceiling. Each is two half discs. */
function createSlabs(): Block[] {
    const halves = [[FIRST, FIRST_RADIUS], [SECOND, SECOND_RADIUS]] as const;
    return [
        ...halves.flatMap(([frame, radius]) => [
            createSlab('oak', ROOMS, [0, Math.PI * radius], [0, radius], 0, frame),
            createBlock({ look: 'plaster', rooms: ROOMS, frame, x: [0, Math.PI * radius], y: [CEILING, CEILING + CEILING_THICKNESS], z: [0, radius], isPassable: true }),
        ]),
        createSlab('oak', ROOMS, [SPINE_X, MOUTH_X], createDoorwayOpening(DOORWAY).along, 0),
    ];
}

/** Creates a line of light in the ceiling, which winds in as the wall does. */
function createLightLine(): Block[] {
    const across: Extent = [WAY / 2 - 0.12, WAY / 2 + 0.12];
    const createPart = (frame: Frame, length: number, z: Extent): Block => createBlock({
        look: 'glow', rooms: ROOMS, frame, x: [0, length], y: [CEILING - 0.014, CEILING], z, isPassable: true,
    });
    const last = THIRD_RADIUS - WAY / 2;
    return [
        createPart(FIRST, Math.PI * FIRST_RADIUS, across),
        createPart(SECOND, Math.PI * SECOND_RADIUS, across),
        createPart({ ...THIRD, radius: last }, Math.PI * last, [-0.12, 0.12]),
    ];
}
