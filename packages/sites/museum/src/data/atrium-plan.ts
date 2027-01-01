import { ATRIUM_NORTH_Z, ATRIUM_RADIUS, ATRIUM_SOUTH_Z, BALCONY_WIDTH, END_LENGTH, NORTH_END, SOUTH_END } from './atrium-frames';
import { type Block, createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, SOUTH, WALL_THICKNESS, WEST } from './constants';
import type { Rib } from './curved-ceiling';
import { createDoorway, createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import type { Frame } from './frame';
import { createBench, createColumn, createFloor, createPlantBlock, createPlinth, createRoundBench } from './furniture';
import { GLASS_FLOOR, GLASS_FLOOR_BLOCKS, GLASS_HOLE_HALF_WIDTH } from './glass-floor-plan';
import { STAIR_HOLE } from './lower-stairs-plan';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import { GROUND_BY_THE_STAIRS, PANEL_HEIGHT, STAIRCASE_BLOCKS, STAIRCASE_SURFACES } from './staircase-plan';
import { createWall, type WallOpening } from './wall';

// The atrium is an oval hall, 16 m by 24 m, under an arched glass roof. A
// balcony runs round it, and two curved flights of stairs climb to it round
// the north end, below a row of tall windows. The ways to seven of the
// galleries are here, three on the ground floor and four on the first. Three
// more are on the lower floor. A round glass floor in the middle looks down
// into the hall there, and stairs go down to it under the west flight.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const HEIGHT = 10;
/** How far the glass roof rises above the walls. */
const ROOF_RISE = 3;
/** Where the steel arches are that cross the roof from side to side. */
export const ATRIUM_ARCH_ZS: readonly number[] = [0, 1, 2, 3, 4].map((i) => ATRIUM_NORTH_Z + (i * (ATRIUM_SOUTH_Z - ATRIUM_NORTH_Z)) / 4);
const COLUMN_RADIUS = 0.11;
/** How far out the roof starts, over the middle of the wall. */
const ROOF_RADIUS = ATRIUM_RADIUS + WALL_THICKNESS / 2;
const ROOMS: readonly RoomId[] = ['atrium'];
const SIDE_Z: Extent = [ATRIUM_NORTH_Z, ATRIUM_SOUTH_Z];
/** The middle of the wall round each end. */
const END_MIDDLE = END_LENGTH / 2;

/** Half the width of the way in from the entrance, and how high it is. */
export const ENTRANCE_HALF_WIDTH = 2.4;
export const ENTRANCE_HEIGHT = 3;
/** The ways to the galleries' corridors. */
export const CHAOS_DOORWAY: Doorway = createDoorway({ gallery: 'Chaos', rooms: ROOMS, x: -ATRIUM_RADIUS, z: -0.5, facing: EAST });
export const MATHEMATICS_DOORWAY: Doorway = createDoorway({ gallery: 'Mathematics', rooms: ROOMS, x: ATRIUM_RADIUS, z: -0.5, facing: WEST });
export const NATURE_DOORWAY: Doorway = createDoorway({ gallery: 'Nature', rooms: ROOMS, x: -ATRIUM_RADIUS, z: -0.5, floor: FIRST_FLOOR, facing: EAST });
export const PAINTING_DOORWAY: Doorway = createDoorway({ gallery: 'Painting', rooms: ROOMS, x: ATRIUM_RADIUS, z: 0.6, floor: FIRST_FLOOR, facing: WEST });
export const FILM_DOORWAY: Doorway = createDoorway({ gallery: 'Film', rooms: ROOMS, x: ATRIUM_RADIUS, z: -4.9, floor: FIRST_FLOOR, facing: WEST, width: 1.8 });
export const LOGIC_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Logic', rooms: ROOMS, frame: SOUTH_END, along: END_MIDDLE, floor: FIRST_FLOOR });
/** It's between the two flights, straight ahead of a visitor who has just come in. */
export const NIGHT_ROOM_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Night Room', rooms: ROOMS, frame: NORTH_END, along: END_MIDDLE, width: 1.6, height: 2.16 });
const DOORWAYS: readonly Doorway[] = [CHAOS_DOORWAY, MATHEMATICS_DOORWAY, NIGHT_ROOM_DOORWAY, NATURE_DOORWAY, PAINTING_DOORWAY, LOGIC_DOORWAY, FILM_DOORWAY];

/** The two sculptures at the foot of the stairs, one on each side of the way to the Night Room. */
export const KLEIN_BOTTLE_SPOT: FloorSpot = { x: -2.75, z: -8.5, floor: 0 };
export const MELTING_SHAPE_SPOT: FloorSpot = { x: 2.75, z: -8.5, floor: 0 };
/** What the hanging spheres hang over: the middle of the glass floor. */
export const RISING_SPHERES_SPOT: FloorSpot = { x: GLASS_FLOOR.x, z: GLASS_FLOOR.z, floor: 0 };

/** Seven tall windows, over the doorway and the stairs. */
const WINDOWS: readonly WallOpening[] = [-3, -2, -1, 0, 1, 2, 3].map((i) => {
    const middle = END_MIDDLE + i * 1.95;
    return { along: [middle - 0.65, middle + 0.65], y: [3.6, 9.2] };
});
const PLANTS: readonly FloorSpot[] = [-1, 1].flatMap((side) => [
    { x: side * 6.45, z: 5.7, floor: 0 },
    { x: side * 6.45, z: 5.7, floor: FIRST_FLOOR },
]);

export const ATRIUM_PLAN: RoomPlan = {
    room: {
        id: 'atrium',
        visibleRooms: ['atrium', 'entrance', 'chaos-corridor', 'mathematics-corridor', 'nature-corridor', 'logic-corridor', 'night-corridor', 'painting-corridor', 'film-corridor', 'illusions-corridor', 'lower-hall', 'lower-stairs', 'chaos-gallery', 'painting-gallery'],
        farRooms: ['chaos-gallery', 'painting-gallery'],
    },
    blocks: [
        ...createWalls(),
        ...createWindowFrames(),
        ...createFloorSlabs(),
        ...GLASS_FLOOR_BLOCKS,
        ...createBalcony(),
        ...STAIRCASE_BLOCKS,
        ...DOORWAYS.flatMap(createDoorwayBlocks),
        ...[KLEIN_BOTTLE_SPOT, MELTING_SHAPE_SPOT].map((spot) => createPlinth(ROOMS, spot)),
        // Under the hanging spheres, with a way through the middle
        ...createRoundBench(ROOMS, RISING_SPHERES_SPOT, 2.9, [-0.75, 0.75]),
        ...createRoundBench(ROOMS, RISING_SPHERES_SPOT, 2.9, [Math.PI - 0.75, Math.PI + 0.75]),
        ...createBench(ROOMS, { x: -7.55, z: -4, floor: FIRST_FLOOR }, 'z'),
        ...createBench(ROOMS, { x: 7.55, z: -2.2, floor: FIRST_FLOOR }, 'z'),
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        // The ground floor, but for where the stairs are solid. A floor inside a flight would stay the closest surface to a
        // visitor at its foot, so they would never start to climb
        createFloor([-ATRIUM_RADIUS, ATRIUM_RADIUS], SIDE_Z, 0),
        createFloor([0, END_LENGTH], [0, ATRIUM_RADIUS], 0, SOUTH_END),
        createFloor([0, END_LENGTH], [BALCONY_WIDTH, ATRIUM_RADIUS], 0, NORTH_END),
        ...GROUND_BY_THE_STAIRS.map((along) => createFloor(along, [0, BALCONY_WIDTH], 0, NORTH_END)),
        ...STAIRCASE_SURFACES,
        ...listBalconyFloors().map(({ x, z, frame }) => createFloor(x, z, FIRST_FLOOR, frame)),
    ],
    doorways: DOORWAYS,
    lamps: [
        // Under the balcony, where the daylight doesn't reach
        { x: -6.3, y: 4, z: 1.6, intensity: 8, range: 6 },
        { x: 6.3, y: 4, z: 1.6, intensity: 8, range: 6 },
        { x: 0, y: 4, z: -11.6, intensity: 5, range: 5 },
    ],
    ceilingPanels: [],
    plants: PLANTS,
    artworks: [],
    // Beside the top of the stairs, which are under the west flight, where a visitor could walk past them
    directions: [{ text: 'Pixels, Illusions, Sound and Machines, downstairs \u2192', size: 0.16, x: -ATRIUM_RADIUS, y: 1.9, z: -3.9, facing: EAST }],
    ribs: createRoofRibs(),
    sculptureLabels: [{
        title: 'Suspended Spheres',
        text: 'One sphere hangs in the middle, with seven rings of six sides round it, which makes 169 in all. Each has its own wire and is raised or lowered separately. Together they draw a wave, spreading rings, a dome, a saddle and a spiral. The shapes are clearest from the balcony.',
        x: 1.6, z: 0.5, floor: 0, facing: SOUTH,
    }, {
        title: 'Klein Bottle',
        text: 'Felix Klein, a German mathematician, described this surface in 1882. It has no inside and no outside, so an ant could walk over the whole of it without crossing an edge. A true Klein bottle needs four dimensions. In three, its neck has to pass through its own side.',
        ...placeLabel({ beside: KLEIN_BOTTLE_SPOT, facing: SOUTH }),
    }, {
        title: 'Six Forms',
        text: 'The solid passes slowly between six forms, among them a pebble, a star fruit, a twisted column, an urn and a sea urchin. A few numbers describe each one: how round it is, how many ribs it has, how deep they are and how far they twist. The shapes in between are mixtures.',
        ...placeLabel({ beside: MELTING_SHAPE_SPOT, facing: SOUTH }),
    }],
};

/** Returns how high the glass roof is over the straight part of the atrium, by how far it is from the middle to the east. */
export function findAtriumRoof(x: number): number {
    return HEIGHT + ROOF_RISE * Math.sqrt(1 - (x / ROOF_RADIUS) ** 2);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createWalls(): Block[] {
    const y: Extent = [0, HEIGHT];
    const bothFloors = (side: 'low' | 'high') => [{ side, floor: 0 }, { side, floor: FIRST_FLOOR }] as const;
    const half = Math.asin(ENTRANCE_HALF_WIDTH / ATRIUM_RADIUS) * ATRIUM_RADIUS;
    return [
        ...createWall({
            rooms: ['atrium', 'chaos-corridor', 'nature-corridor'], axis: 'z', along: SIDE_Z, lowSide: -ATRIUM_RADIUS - WALL_THICKNESS, y,
            openings: [CHAOS_DOORWAY, NATURE_DOORWAY].map(createDoorwayOpening), skirtings: bothFloors('high'),
        }),
        ...createWall({
            rooms: ['atrium', 'mathematics-corridor', 'painting-corridor', 'film-corridor'], axis: 'z', along: SIDE_Z, lowSide: ATRIUM_RADIUS, y,
            openings: [MATHEMATICS_DOORWAY, PAINTING_DOORWAY, FILM_DOORWAY].map(createDoorwayOpening), skirtings: bothFloors('low'),
        }),
        ...createWall({
            rooms: ['atrium', 'night-corridor'], frame: NORTH_END, axis: 'x', along: [0, END_LENGTH], lowSide: -WALL_THICKNESS, y,
            openings: [createDoorwayOpening(NIGHT_ROOM_DOORWAY), ...WINDOWS], skirtings: GROUND_BY_THE_STAIRS.map((along) => ({ side: 'high', floor: 0, along })),
        }),
        ...createWall({
            rooms: ['atrium', 'entrance', 'logic-corridor'], frame: SOUTH_END, axis: 'x', along: [0, END_LENGTH], lowSide: -WALL_THICKNESS, y,
            openings: [{ along: [END_MIDDLE - half, END_MIDDLE + half], y: [-0.3, ENTRANCE_HEIGHT] }, createDoorwayOpening(LOGIC_DOORWAY)], skirtings: bothFloors('high'),
        }),
    ];
}

function createWindowFrames(): Block[] {
    const z: Extent = [-0.18, -0.12];
    const createBar = (x: Extent, y: Extent): Block => createBlock({ look: 'steel', rooms: ROOMS, frame: NORTH_END, x, y, z });
    return WINDOWS.flatMap(({ along, y }) => {
        const middle = (along[0] + along[1]) / 2;
        return [
            createBar([middle - 0.025, middle + 0.025], y),
            ...[4.72, 5.84, 6.96, 8.08].map((bar) => createBar(along, [bar - 0.025, bar + 0.025])),
        ];
    });
}

/** Returns the parts of the balcony: one along each side, and the curve that joins them. */
function listBalconyFloors(): readonly { readonly x: Extent; readonly z: Extent; readonly frame?: Frame }[] {
    const inner = ATRIUM_RADIUS - BALCONY_WIDTH;
    return [
        { x: [-ATRIUM_RADIUS, -inner], z: SIDE_Z },
        { x: [inner, ATRIUM_RADIUS], z: SIDE_Z },
        { x: [0, END_LENGTH], z: [0, BALCONY_WIDTH], frame: SOUTH_END },
    ];
}

function createFloorSlabs(): Block[] {
    const createStone = (x: Extent, z: Extent, frame?: Frame): Block => createBlock({ look: 'stone', rooms: ROOMS, frame, x, y: [-0.3, 0], z, isPassable: true });
    const { x, z } = GLASS_FLOOR;
    const holeX: Extent = [x - GLASS_HOLE_HALF_WIDTH, x + GLASS_HOLE_HALF_WIDTH];
    const holeZ: Extent = [z - GLASS_HOLE_HALF_WIDTH, z + GLASS_HOLE_HALF_WIDTH];
    return [
        // Round the glass floor, and round the stairs to the lower floor
        createStone([-ATRIUM_RADIUS, holeX[0]], SIDE_Z),
        createStone([holeX[1], ATRIUM_RADIUS], SIDE_Z),
        createStone(holeX, [SIDE_Z[0], holeZ[0]]),
        createStone(holeX, [holeZ[1], SIDE_Z[1]]),
        createStone([0, END_LENGTH], [STAIR_HOLE.across[1], ATRIUM_RADIUS], NORTH_END),
        createStone([STAIR_HOLE.along[1], END_LENGTH], STAIR_HOLE.across, NORTH_END),
        createStone([0, END_LENGTH], [0, ATRIUM_RADIUS], SOUTH_END),
        // A raised floor is stone on top, and plaster underneath, where it's the ceiling of the floor below
        ...listBalconyFloors().flatMap(({ x, z, frame }) => [
            createBlock({ look: 'stone', rooms: ROOMS, frame, x, y: [FIRST_FLOOR - 0.05, FIRST_FLOOR], z, isPassable: true }),
            createBlock({ look: 'plaster', rooms: ROOMS, frame, x, y: [FIRST_FLOOR - 0.32, FIRST_FLOOR - 0.05], z, isPassable: true }),
        ]),
    ];
}

/** Creates the glass panels with a steel handrail along the edge of the balcony, and the slim columns under it. */
function createBalcony(): Block[] {
    const y: Extent = [FIRST_FLOOR + 0.02, FIRST_FLOOR + PANEL_HEIGHT];
    const railY: Extent = [y[1], y[1] + 0.05];
    const inner = ATRIUM_RADIUS - BALCONY_WIDTH;
    const curve: Extent = [0, END_LENGTH];
    return [
        createBlock({ look: 'glass', rooms: ROOMS, frame: SOUTH_END, x: curve, y, z: [BALCONY_WIDTH - 0.04, BALCONY_WIDTH - 0.01] }),
        createBlock({ look: 'steel', rooms: ROOMS, frame: SOUTH_END, x: curve, y: railY, z: [BALCONY_WIDTH - 0.055, BALCONY_WIDTH + 0.005], isPassable: true }),
        ...[-1, 1].flatMap((side) => {
            const middle = side * (inner + 0.025);
            return [
                createBlock({ look: 'glass', rooms: ROOMS, x: [middle - 0.015, middle + 0.015], y, z: SIDE_Z }),
                createBlock({ look: 'steel', rooms: ROOMS, x: [middle - 0.03, middle + 0.03], y: railY, z: SIDE_Z, isPassable: true }),
                ...[-5.4, -1.9, 1.6].map((z) => createColumn(ROOMS, { x: side * (inner + 0.35), z, floor: 0 }, FIRST_FLOOR - 0.32, COLUMN_RADIUS)),
                // Round the south end, clear of the way in
                ...[0.62, 1.02].map((angle) => createColumn(ROOMS, {
                    x: side * (inner + 0.35) * Math.cos(angle), z: ATRIUM_SOUTH_Z + (inner + 0.35) * Math.sin(angle), floor: 0,
                }, FIRST_FLOOR - 0.32, COLUMN_RADIUS)),
            ];
        }),
    ];
}

/** Creates the steel under the glass roof. The glass itself isn't drawn, so the sky shows between the ribs, and the sun shines through. */
function createRoofRibs(): Rib[] {
    const ribs: Rib[] = [];
    const pieces = 24;
    // Arches from side to side, and half arches round the ends that meet at the top
    for (const z of ATRIUM_ARCH_ZS) addRib(0.07, pieces, (part) => [ROOF_RADIUS * Math.cos(part * Math.PI), HEIGHT + ROOF_RISE * Math.sin(part * Math.PI), z]);
    for (const [middle, side] of [[ATRIUM_NORTH_Z, -1], [ATRIUM_SOUTH_Z, 1]] as const) {
        for (let i = 1; i < 8; i++) {
            const angle = (i / 8) * Math.PI;
            addRib(0.05, pieces / 2, (part) => {
                const outward = ROOF_RADIUS * Math.cos((part * Math.PI) / 2);
                return [outward * Math.cos(angle), HEIGHT + ROOF_RISE * Math.sin((part * Math.PI) / 2), middle + side * outward * Math.sin(angle)];
            });
        }
    }
    // Rings all the way round, each higher and narrower than the last, and the ridge
    for (const climb of [0, 0.36, 0.72, 1.12]) {
        const radius = ROOF_RADIUS * Math.cos(climb);
        const y = HEIGHT + ROOF_RISE * Math.sin(climb);
        addRib(climb === 0 ? 0.1 : 0.035, 2 * pieces + 2, (part) => {
            const step = Math.round(part * (2 * pieces + 2));
            // Round the south end, up the west side, round the north end, and back down the east side to the start
            const isSouth = step <= pieces;
            const angle = step === 2 * pieces + 2 ? 0 : ((isSouth ? step : step - 1) / pieces) * Math.PI;
            return [radius * Math.cos(angle), y, (isSouth || step === 2 * pieces + 2 ? ATRIUM_SOUTH_Z : ATRIUM_NORTH_Z) + radius * Math.sin(angle)];
        });
    }
    addRib(0.05, 1, (part) => [0, HEIGHT + ROOF_RISE, ATRIUM_NORTH_Z + part * (ATRIUM_SOUTH_Z - ATRIUM_NORTH_Z)]);
    return ribs;

    function addRib(radius: number, count: number, place: (part: number) => readonly [number, number, number]): void {
        ribs.push({ rooms: ROOMS, radius, points: Array.from({ length: count + 1 }, (_, i) => place(i / count)) });
    }
}
