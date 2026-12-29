import { FILM_DOORWAY } from './atrium-plan';
import { type Block, createBlock, type Extent } from './block';
import { FIRST_FLOOR, SOUTH, WALL_THICKNESS } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, createPaintRoundDoorway, type Doorway } from './doorway';
import { createFloor, createPlinth } from './furniture';
import type { DaylightFade, FloorSpot, RoomId, RoomPlan } from './room-plan';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';

// The corridor to the Film gallery, like the way into a cinema. It runs east
// from the end of the balcony, with no windows, and gets dark on the way. The
// visitor walks toward a head made of glowing lines, which lights the far
// end, and the gallery is on the left just before it.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['film-corridor'];
const FLOOR = FIRST_FLOOR;
const WEST_X = 5.3;
const EAST_X = 20;
const NORTH_Z = -13.3;
const SOUTH_Z = -10.3;
const CEILING = FLOOR + 3;
const TOP = CEILING + CEILING_THICKNESS;
/** Where the atrium's own wall stops. */
const ATRIUM_EAST_X = 8.3;

/** How the daylight fades, on the way from the atrium. It's gone before the visitor reaches the gallery. */
const FILM_FADE: DaylightFade = { x: FILM_DOORWAY.x, z: FILM_DOORWAY.z, length: 10 };

/** The sculpture at the far end, which lights it. */
export const WIREFRAME_HEAD_SPOT: FloorSpot = { x: 18.3, z: -11.8, floor: FLOOR };
/** The gallery's own doorway, on the left. */
export const FILM_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Film', rooms: ROOMS, x: 15, z: NORTH_Z, floor: FLOOR, facing: SOUTH, width: 1.8, height: 2.4, hasNameOver: false,
});

export const FILM_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'film-corridor', minX: WEST_X - WALL_THICKNESS, maxX: EAST_X + WALL_THICKNESS, minY: FLOOR - 1, maxY: FLOOR + 5,
        minZ: NORTH_Z - 0.15, maxZ: SOUTH_Z + 0.15,
        visibleRooms: ['film-corridor', 'film-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor', 'logic-corridor'],
        fade: FILM_FADE,
    },
    blocks: [
        ...createWalls(),
        createSlab([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z]),
        // The floor reaches through the doorway from the atrium
        createSlab(createDoorwayOpening(FILM_DOORWAY).along, [SOUTH_Z, SOUTH_Z + WALL_THICKNESS]),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, look: 'dark' }),
        ...createDoorwayBlocks(FILM_GALLERY_DOORWAY),
        createPlinth(ROOMS, WIREFRAME_HEAD_SPOT),
    ],
    walkingSurfaces: [
        createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z + WALL_THICKNESS], FLOOR),
        // Through the doorway into the gallery
        createFloor(createDoorwayOpening(FILM_GALLERY_DOORWAY).along, [NORTH_Z - WALL_THICKNESS, NORTH_Z], FLOOR),
    ],
    doorways: [FILM_GALLERY_DOORWAY],
    // Inside the sculpture
    lamps: [{ x: WIREFRAME_HEAD_SPOT.x, y: FLOOR + 1.25, z: WIREFRAME_HEAD_SPOT.z, intensity: 3.5, range: 8, colour: 0x7dffb4 }],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [{
        title: 'Film',
        text: 'Artists and programmers have been making landscapes by computer since the 1970s. This gallery follows a single valley through some forty years of that history, from glowing green lines to the soft light of a present-day film. All five versions were made for the museum and run side by side, so that they can be compared. The other works show an ocean, a planet and a city at night. Please take a seat.',
        x: 10.9, y: FLOOR + 1.62, z: NORTH_Z, facing: SOUTH, width: 1.5, isDark: true,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSlab(x: Extent, z: Extent): Block {
    return createBlock({ look: 'slate', rooms: ROOMS, x, y: [FLOOR - 0.3, FLOOR], z, isPassable: true });
}

function createWalls(): Block[] {
    const y: Extent = [FLOOR, TOP];
    const ends: Extent = [NORTH_Z, SOUTH_Z];
    return [
        ...createWall({ rooms: ROOMS, axis: 'z', along: ends, lowSide: WEST_X - WALL_THICKNESS, y, look: 'wine' }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: ends, lowSide: EAST_X, y, look: 'wine' }),
        // The gallery is on the other side of this one, and it's higher
        ...createWall({
            rooms: ['film-corridor', 'film-gallery'], axis: 'x', along: [WEST_X - WALL_THICKNESS, EAST_X + WALL_THICKNESS], lowSide: NORTH_Z - WALL_THICKNESS, y: [FLOOR, FLOOR + 4.6], look: 'wine',
            openings: [createDoorwayOpening(FILM_GALLERY_DOORWAY)],
        }),
        // It hides the doorway from the balcony, so that daylight never shines in, and the visitor never sees in from there
        createBlock({ look: 'wine', rooms: ROOMS, x: [13.55, 13.8], y: [FLOOR, CEILING], z: [NORTH_Z, NORTH_Z + 0.9] }),
        // The atrium's own wall is the start of the south wall, painted on this side
        ...createWall({ rooms: ROOMS, axis: 'x', along: [ATRIUM_EAST_X, EAST_X + WALL_THICKNESS], lowSide: SOUTH_Z, y, look: 'wine' }),
        ...createPaintRoundDoorway(FILM_DOORWAY, { rooms: ROOMS, look: 'wine', along: [WEST_X, ATRIUM_EAST_X], y, z: [SOUTH_Z - 0.01, SOUTH_Z] }),
    ];
}
