import { HOLD_ON_TIGHT, HYPNOTIC_VIBES, type VisitorPlace } from '../artworks';
import { type Block, createBlock, type Extent } from './block';
import { COLONNADE_BLOCKS, COLONNADE_LAMPS, COLONNADE_OPENING, COLONNADE_SURFACES } from './colonnade-plan';
import { EAST, LOWER_FLOOR, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { ENTRANCE_SOUTH_Z, ILLUSIONS_DOORWAY } from './entrance-plan';
import { createFloor, createPlantBlock, createPlinth, createRoundStand } from './furniture';
import { ILLUSIONS_PASSAGE_END } from './lower-hall-plan';
import type { FloorSpot, RoomId, RoomPlan, WalkingSurface } from './room-plan';
import { placeLabel } from './sculpture-label';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall, type WallOpening } from './wall';
import { hangOnWall } from './wall-spot';

// The way down to the Illusions gallery, east of the entrance hall. From a
// lobby beside the hall, one flight goes down south to a landing under a
// window, and a second one comes back north, below the lobby. It arrives in a
// hall below the ground with two sculptures. The gallery is on the left, and
// a colonnade that looks longer than it is on the right. The passage to the
// Lower Hall is straight ahead, beside the impossible triangle.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['illusions-corridor'];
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
const WINDOW: WallOpening = { along: [7.1, 9.3], y: [0.4, 2.7] };

/** The hole in the lawn that the stairs go down through, from the edge of the lobby to the wall beyond the landing. */
export const STAIRWELL: { readonly x: Extent; readonly z: Extent } = { x: [WEST_X - 0.1, EAST_X + 0.1], z: [STAIRS_NORTH_Z - 0.1, LANDING_SOUTH_Z + 0.1] };

/** The impossible triangle, and where to stand to see it join up. */
export const IMPOSSIBLE_TRIANGLE_SPOT: FloorSpot = { x: 9.15, z: 6.3, floor: LOWER_FLOOR };
export const IMPOSSIBLE_TRIANGLE_VIEWPOINT: VisitorPlace = {
    x: 8.3, z: 10.9, floor: LOWER_FLOOR, heading: Math.atan2(IMPOSSIBLE_TRIANGLE_SPOT.z - 10.9, IMPOSSIBLE_TRIANGLE_SPOT.x - 8.3),
};
/** The block with two shadows, on a round stand in the corner beside the stairs. */
export const TWO_SHADOWS_SPOT: FloorSpot = { x: 9.15, z: 14.35, floor: LOWER_FLOOR };
export const TWO_SHADOWS_STAND_HEIGHT = 0.9;
export const TWO_SHADOWS_STAND_RADIUS = 0.48;
/**
 * The lamp that casts its shadow. It's on the wall across from it, out of
 * everyone's way, and a little to one side, so that the shadow falls beside
 * the block for someone who reads the label. It's hardly higher than the
 * block, or the shadow would be stretched.
 */
export const TWO_SHADOWS_LAMP = { x: WEST_X + 0.27, y: LOWER_FLOOR + 1.95, z: 14.95, wallX: WEST_X } as const;
/** The rooms that the lamp is lit for. Others can see the stairs down to the hall, but not the corner that the block is in. */
export const TWO_SHADOWS_LAMP_ROOMS: readonly RoomId[] = ['illusions-corridor', 'illusions-gallery', 'lower-hall'];

/** The gallery's own doorway, on the left. */
export const ILLUSIONS_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Illusions', rooms: ROOMS, x: WEST_X, z: 10, floor: LOWER_FLOOR, facing: EAST, width: 1.8, height: 2.4,
});
const PLACE = { floor: LOWER_FLOOR, ceiling: HALL_CEILING, hasLights: false };
const PLANTS: readonly FloorSpot[] = [{ x: EAST_X - 0.4, z: LOBBY_NORTH_Z + 0.4, floor: 0 }];

export const ILLUSIONS_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'illusions-corridor',
        visibleRooms: ['illusions-corridor', 'illusions-gallery', 'entrance', 'atrium', 'chaos-corridor', 'lower-hall', 'lower-stairs'],
    },
    blocks: [
        ...createWalls(),
        ...createStairs(),
        ...createWindowBars(),
        createSlab([WEST_X, EAST_X], [LOBBY_NORTH_Z, STAIRS_NORTH_Z], 0),
        // The floor reaches through the doorway from the entrance hall
        createSlab([WEST_X - WALL_THICKNESS, WEST_X], createDoorwayOpening(ILLUSIONS_DOORWAY).along, 0),
        createSlab([WEST_X, EAST_X], [STAIRS_SOUTH_Z, LANDING_SOUTH_Z], LANDING),
        createSlab([WEST_X, EAST_X], [HALL_NORTH_Z, STAIRS_NORTH_Z], LOWER_FLOOR),
        // Through the opening from the Lower Hall's passage
        createSlab(ILLUSIONS_PASSAGE_END.x, [HALL_NORTH_Z - WALL_THICKNESS, HALL_NORTH_Z], LOWER_FLOOR),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [LOBBY_NORTH_Z, LANDING_SOUTH_Z], ceiling: CEILING }),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [HALL_NORTH_Z, STAIRS_NORTH_Z], ceiling: HALL_CEILING }),
        ...createDoorwayBlocks({ ...ILLUSIONS_DOORWAY, rooms: ROOMS, x: WEST_X, facing: EAST }),
        ...createDoorwayBlocks(ILLUSIONS_GALLERY_DOORWAY),
        createPlinth(ROOMS, IMPOSSIBLE_TRIANGLE_SPOT),
        createRoundStand(ROOMS, TWO_SHADOWS_SPOT, TWO_SHADOWS_STAND_RADIUS, TWO_SHADOWS_STAND_HEIGHT),
        ...COLONNADE_BLOCKS,
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        createFloor([WEST_X - WALL_THICKNESS, EAST_X], [LOBBY_NORTH_Z, STAIRS_NORTH_Z], 0),
        createFlight([SPINE[0], EAST_X], 0),
        createFloor([WEST_X, EAST_X], [STAIRS_SOUTH_Z, LANDING_SOUTH_Z], LANDING),
        createFlight([WEST_X, SPINE[0]], LOWER_FLOOR),
        // Through the doorway into the gallery
        createFloor([WEST_X - WALL_THICKNESS, EAST_X], [HALL_NORTH_Z, STAIRS_NORTH_Z], LOWER_FLOOR),
        ...COLONNADE_SURFACES,
    ],
    doorways: [ILLUSIONS_GALLERY_DOORWAY],
    lamps: [
        { x: 8.2, y: 2.2, z: 16.8, intensity: 9, range: 9 },
        { x: 7.6, y: LOWER_FLOOR + 2.6, z: 13.2, intensity: 3.5, range: 6 },
        { x: 8, y: LOWER_FLOOR + 2.7, z: 8.2, intensity: 6, range: 7 },
        ...COLONNADE_LAMPS,
    ],
    ceilingPanels: [
        { x: 8.2, z: 14.2, ceiling: CEILING, sizeX: 1.8, sizeZ: 0.5 },
        { x: 8.2, z: 18.6, ceiling: CEILING, sizeX: 1.8, sizeZ: 0.5 },
        { x: 7.6, z: 13.2, ceiling: HALL_CEILING, sizeX: 0.5, sizeZ: 1.8 },
        { x: 7.6, z: 8.2, ceiling: HALL_CEILING, sizeX: 0.5, sizeZ: 1.8 },
    ],
    plants: PLANTS,
    artworks: [
        ...hangOnWall({ spots: [{ artwork: HYPNOTIC_VIBES, fromLeft: 1.75, pictureHeight: 1.2 }], leftEnd: { x: WEST_X, z: 9.1 }, facing: EAST, ...PLACE }),
        ...hangOnWall({ spots: [{ artwork: HOLD_ON_TIGHT, fromLeft: 6.9, pictureHeight: 1.2 }], leftEnd: { x: EAST_X, z: HALL_NORTH_Z }, facing: WEST, ...PLACE }),
    ],
    viewpoints: [IMPOSSIBLE_TRIANGLE_VIEWPOINT],
    wallTexts: [{
        title: 'Illusions',
        text: 'The eye takes in patches of light, and the brain works out what they are most likely to be. It is quick and usually right. The works in this gallery are among the pictures that it gets wrong, and many were first made by scientists who wanted to know why. Two of them, here and in the gallery, have footprints on the floor to stand on. Some works move in ways that can cause dizziness. Those can be slowed or stopped with the controls beside them.',
        x: WEST_X, y: LOWER_FLOOR + 1.62, z: 13.3, facing: EAST, width: 1.5,
    }, {
        title: 'The Long Colonnade',
        text: 'This colonnade is about six metres long, although from here it looks three times that. Toward the far end the columns grow shorter and stand closer together, the floor rises, the ceiling drops and the walls draw in. Francesco Borromini built a colonnade on the same principle in the early 1650s, in the courtyard of the Palazzo Spada in Rome. Visitors are welcome to walk in as far as the rail.',
        x: EAST_X, y: LOWER_FLOOR + 1.62, z: 7.78, facing: WEST, width: 0.92,
    }],
    sculptureLabels: [{
        title: 'Impossible Triangle',
        text: 'From the footprints on the floor, three beams appear to meet at three right angles, which no triangle can have. The Swedish artist Oscar Reutersvärd drew the figure in 1934. A sculpture of it, 13.5 metres high, has stood in East Perth, Australia, since 1999. Walk round this one to see where the gap is.',
        ...placeLabel({ beside: IMPOSSIBLE_TRIANGLE_SPOT, facing: SOUTH, aside: -0.85 }),
    }, {
        title: 'Rabbit and Duck',
        text: 'Turn the block by hand, and its shadow changes from a rabbit to a duck. The block was built up in thin layers, each as wide as a rabbit is at that height and as deep as a duck. The pairing comes from a drawing in a German magazine of 1892 that can be seen as either animal. The psychologist Joseph Jastrow later made it famous.',
        ...placeLabel({ beside: TWO_SHADOWS_SPOT, facing: (-3 * Math.PI) / 4, reach: TWO_SHADOWS_STAND_RADIUS }),
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates half of the way down, by its height at the north end. Both flights have the landing at the south end. */
function createFlight(x: Extent, northHeight: number): WalkingSurface {
    return { ...createFloor(x, [STAIRS_NORTH_Z, STAIRS_SOUTH_Z], northHeight), southRise: LANDING - northHeight };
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
            rooms: ['illusions-corridor', 'illusions-gallery'], axis: 'z', along: [HALL_NORTH_Z - WALL_THICKNESS, southEnd], lowSide: WEST_X - WALL_THICKNESS, y: [LOWER_FLOOR, 0],
            // As far as the stairs, its top is just under the floor that covers it, which shows in the doorway from the entrance
            openings: [createDoorwayOpening(ILLUSIONS_GALLERY_DOORWAY), { along: [HALL_NORTH_Z - WALL_THICKNESS, STAIRS_NORTH_Z], y: [-0.01, 0] }],
            skirtings: [{ side: 'high', floor: LOWER_FLOOR, along: hallSkirting }],
        }),
        // Painted green in the hall, since a shadow is hard to see on a white wall that other lamps light too
        ...createWall({
            rooms: ROOMS, axis: 'z', along: [HALL_NORTH_Z - WALL_THICKNESS, STAIRS_NORTH_Z], lowSide: EAST_X, y: [LOWER_FLOOR, 0], openings: [COLONNADE_OPENING],
            skirtings: [{ side: 'low', floor: LOWER_FLOOR, along: hallSkirting }], look: 'green',
        }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: [STAIRS_NORTH_Z, southEnd], lowSide: EAST_X, y: [LOWER_FLOOR, 0] }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: across, lowSide: HALL_NORTH_Z - WALL_THICKNESS, y: [LOWER_FLOOR, HALL_CEILING + CEILING_THICKNESS],
            openings: [{ along: ILLUSIONS_PASSAGE_END.x, y: [LOWER_FLOOR - 0.3, LOWER_FLOOR + 2.7] }], skirtings: [{ side: 'high', floor: LOWER_FLOOR }],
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
