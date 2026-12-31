import { type Block, createBlock, type Extent } from './block';
import { EAST, LOWER_FLOOR, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createFloor, createPlinth, createSlab } from './furniture';
import { LOWER_HALL_WALL, PIXELS_DOORWAY } from './lower-hall-plan';
import type { DaylightFade, FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';

// The corridor to the Pixels gallery. It runs west from the Lower Hall to a
// sculpture in an alcove, and turns right just before it. The gallery is on
// the left at the end. The turn keeps the hall's daylight out. The alcove is
// a square that's missing from the edge of the gallery, so the gallery's own
// walls are round it.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['pixels-corridor'];
const FLOOR = LOWER_FLOOR;
const CEILING = FLOOR + 2.9;
const LOOK = 'petrol';
/** The hall's wall is round, so the corridor starts a little way inside it. */
const START_X = PIXELS_DOORWAY.x - WALL_THICKNESS + 0.08;
/** Its walls and ceiling go further in, or there would be a slit on each side. */
const WALLS_START_X = START_X + 0.15;
/** The first part, up to the back of the alcove. */
const FIRST_Z: Extent = [-3.1, -0.9];
/** The second part, up to the gallery's wall on the west. */
export const PIXELS_SECOND_PART = { x: [-11.1, -8.9], z: [-7.8, FIRST_Z[0]] } as const;
const { x: SECOND_X, z: SECOND_Z } = PIXELS_SECOND_PART;
const ALCOVE_X = -13.3;

/** How the daylight fades, on the way from the hall. It's gone by the gallery's doorway. */
const PIXELS_FADE: DaylightFade = { x: START_X, z: PIXELS_DOORWAY.z, length: 8 };

/** The sculpture in the alcove. A visitor sees it from the hall, straight ahead. */
export const CUBE_FOX_SPOT: FloorSpot = { x: -12.25, z: -2, floor: FLOOR };
/** The gallery's own doorway, on the left. */
export const PIXELS_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Pixels', rooms: ROOMS, x: SECOND_X[0], z: -6.7, floor: FLOOR, facing: EAST, width: 1.8, height: 2.4, hasNameOver: false,
});

export const PIXELS_CORRIDOR_PLAN: RoomPlan = {
    room: { id: 'pixels-corridor', visibleRooms: ['pixels-corridor', 'pixels-gallery', 'lower-hall', 'sound-corridor'], fade: PIXELS_FADE },
    blocks: [
        ...createWalls(),
        createSlab('slate', ROOMS, [ALCOVE_X, START_X + 0.05], FIRST_Z, FLOOR),
        createSlab('slate', ROOMS, SECOND_X, SECOND_Z, FLOOR),
        ...createCeiling({ rooms: ROOMS, x: [ALCOVE_X, WALLS_START_X], z: FIRST_Z, ceiling: CEILING, look: 'dark' }),
        ...createCeiling({ rooms: ROOMS, x: SECOND_X, z: SECOND_Z, ceiling: CEILING, look: 'dark' }),
        ...createDoorwayBlocks(PIXELS_GALLERY_DOORWAY),
        createPlinth(ROOMS, CUBE_FOX_SPOT),
    ],
    walkingSurfaces: [
        createFloor([ALCOVE_X, START_X], FIRST_Z, FLOOR),
        createFloor(SECOND_X, SECOND_Z, FLOOR),
    ],
    doorways: [PIXELS_GALLERY_DOORWAY],
    lamps: [{ x: CUBE_FOX_SPOT.x + 0.75, y: FLOOR + 2.7, z: CUBE_FOX_SPOT.z, intensity: 6, range: 4.5 }],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [{
        title: 'Pixels',
        text: 'The pictures in this gallery are drawn in small squares, as nearly every picture on a computer was in the 1970s and 1980s. A screen then might have had sixteen colours, and memory for only one or two pictures. The people who drew for those machines found ways to get movement, shading and firelight out of very little. The works here were made for the museum, and each one shows how its trick is done.',
        x: SECOND_X[1], y: FLOOR + 1.62, z: -5.2, facing: WEST, width: 1.5, isDark: true,
    }],
    sculptureLabels: [{
        title: 'Fox in Cubes',
        text: 'The fox starts as a few large cubes. Each one divides into eight, and those outside the animal fall away, until there are several thousand and its ears and its eyes can be made out. Then the cubes join up again. Smaller pieces show more, but a computer needs more memory and more time to draw them.',
        ...placeLabel({ beside: CUBE_FOX_SPOT, facing: EAST }),
        isDark: true,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates the walls that aren't the gallery's own. */
/** Paints this side of the hall's wall, round the doorway. */
function createPaint(): Block[] {
    const [from, to] = createDoorwayOpening(PIXELS_DOORWAY).along;
    const createFace = (x: Extent, y: Extent): Block => createBlock({
        look: LOOK, rooms: ROOMS, frame: LOWER_HALL_WALL, x, y, z: [-WALL_THICKNESS - 0.01, -WALL_THICKNESS], isPassable: true,
    });
    return [createFace([from - 0.4, from], [FLOOR, CEILING]), createFace([to, to + 0.4], [FLOOR, CEILING]), createFace([from, to], [FLOOR + PIXELS_DOORWAY.height, CEILING])];
}

function createWalls(): Block[] {
    const y: Extent = [FLOOR, CEILING + CEILING_THICKNESS];
    const [north, south] = FIRST_Z;
    return [
        ...createWall({ rooms: ROOMS, axis: 'x', along: [ALCOVE_X, WALLS_START_X], lowSide: south, y, look: LOOK }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [SECOND_X[1] + WALL_THICKNESS, WALLS_START_X], lowSide: north - WALL_THICKNESS, y, look: LOOK }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: [SECOND_Z[0], north], lowSide: SECOND_X[1], y, look: LOOK }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [SECOND_X[0], SECOND_X[1] + WALL_THICKNESS], lowSide: SECOND_Z[0] - WALL_THICKNESS, y, look: LOOK }),
        ...createPaint(),
    ];
}
