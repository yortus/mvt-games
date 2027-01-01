import { FILM_DOORWAY } from './atrium-plan';
import { type Block, createBlock, type Extent } from './block';
import { FIRST_FLOOR, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { createFloor, createPlinth, createSlab } from './furniture';
import type { DaylightFade, FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import { CEILING_THICKNESS, createCeiling } from './skylight';
import { createWall } from './wall';

// The corridor to the Film gallery, like the way into a cinema. It runs east
// from the balcony, with no windows, and gets dark on the way. The visitor
// walks toward a head made of glowing lines, which lights the far end, and
// the gallery is on the left just before it.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['film-corridor'];
const FLOOR = FIRST_FLOOR;
const WEST_X = 8.3;
const EAST_X = 20;
const NORTH_Z = -6.2;
const SOUTH_Z = -3.6;
const CEILING = FLOOR + 3;
const TOP = CEILING + CEILING_THICKNESS;

/** How the daylight fades, on the way from the atrium. It's gone before the visitor reaches the gallery. */
const FILM_FADE: DaylightFade = { x: WEST_X, z: FILM_DOORWAY.z, length: 6.5 };

/** The sculpture at the far end, which lights it. */
export const WIREFRAME_HEAD_SPOT: FloorSpot = { x: 18.5, z: -4.9, floor: FLOOR };
/** The gallery's own doorway, on the left. */
export const FILM_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Film', rooms: ROOMS, x: 15, z: NORTH_Z, floor: FLOOR, facing: SOUTH, width: 1.8, height: 2.4, hasNameOver: false,
});

export const FILM_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'film-corridor',
        visibleRooms: ['film-corridor', 'film-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor', 'logic-corridor', 'night-corridor', 'lower-stairs'],
        fade: FILM_FADE,
    },
    blocks: [
        ...createWalls(),
        createSlab('slate', ROOMS, [WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR),
        // The floor reaches through the doorway from the atrium
        createSlab('slate', ROOMS, [8, WEST_X], createDoorwayOpening(FILM_DOORWAY).along, FLOOR),
        ...createCeiling({ rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z, SOUTH_Z], ceiling: CEILING, look: 'dark' }),
        ...createDoorwayBlocks(FILM_GALLERY_DOORWAY),
        createPlinth(ROOMS, WIREFRAME_HEAD_SPOT),
    ],
    walkingSurfaces: [
        createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR),
        createFloor([8, WEST_X + 0.05], createDoorwayOpening(FILM_DOORWAY).along, FLOOR),
        // Through the doorway into the gallery
        createFloor(createDoorwayOpening(FILM_GALLERY_DOORWAY).along, [NORTH_Z - WALL_THICKNESS - 0.05, NORTH_Z], FLOOR),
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
        x: 11.6, y: FLOOR + 1.62, z: NORTH_Z, facing: SOUTH, width: 1.5, isDark: true,
    }],
    outsideSeenFrom: ['mathematics-corridor'],
    sculptureLabels: [{
        title: 'Wireframe Head',
        text: 'Early computers could draw a line far more quickly than they could shade a surface, so solid objects were shown as nets of lines. In 1972 Frederic Parke, a student at the University of Utah, animated a human face by computer, one of the first ever made. It was modelled on his wife\'s.',
        ...placeLabel({ beside: WIREFRAME_HEAD_SPOT, facing: WEST }),
        isDark: true,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createWalls(): Block[] {
    const y: Extent = [FLOOR - 0.3, TOP];
    const paintY: Extent = [FLOOR, CEILING];
    const paintX: Extent = [WEST_X, WEST_X + 0.01];
    const [doorwayNorth, doorwaySouth] = createDoorwayOpening(FILM_DOORWAY).along;
    const createPaint = (z: Extent, height: Extent): Block => createBlock({ look: 'wine', rooms: ROOMS, x: paintX, y: height, z, isPassable: true });
    return [
        ...createWall({ rooms: ROOMS, axis: 'z', along: [NORTH_Z, SOUTH_Z], lowSide: EAST_X, y, look: 'wine' }),
        // The gallery is on the other side of this one, and it's higher
        ...createWall({
            rooms: ['film-corridor', 'film-gallery'], axis: 'x', along: [WEST_X, EAST_X + WALL_THICKNESS], lowSide: NORTH_Z - WALL_THICKNESS, y: [FLOOR - 0.3, FLOOR + 4.6], look: 'wine',
            openings: [createDoorwayOpening(FILM_GALLERY_DOORWAY)],
        }),
        // It hides the doorway from the balcony, so that daylight never shines in, and the visitor never sees in from there
        createBlock({ look: 'wine', rooms: ROOMS, x: [13.5, 13.75], y: [FLOOR, CEILING], z: [NORTH_Z, NORTH_Z + 0.9] }),
        ...createWall({ rooms: ROOMS, axis: 'x', along: [WEST_X, EAST_X + WALL_THICKNESS], lowSide: SOUTH_Z, y, look: 'wine' }),
        // The atrium's own wall is the west one, painted on this side
        createPaint([NORTH_Z, doorwayNorth], paintY),
        createPaint([doorwaySouth, SOUTH_Z], paintY),
        createPaint([doorwayNorth, doorwaySouth], [FLOOR + FILM_DOORWAY.height, CEILING]),
    ];
}
