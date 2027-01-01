import { OPTICAL_MOTION } from '../artworks';
import { PAINTING_DOORWAY } from './atrium-plan';
import { createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, WALL_THICKNESS, WEST } from './constants';
import type { Dome } from './curved-ceiling';
import { createDoorway, createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import type { Frame } from './frame';
import { createFloor, createPlinth, createSlab } from './furniture';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import { createWall } from './wall';
import { hangInCurve, writeInCurve } from './wall-spot';

// The way to the Painting gallery, east of the balcony. A short passage opens
// into a small round room under a dome, with a knot in the middle. The
// gallery is on the right.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['painting-corridor'];
const FLOOR = FIRST_FLOOR;
const WIDTH = 3;
const CEILING = FLOOR + 3.4;
const START_X = 8.3;
const MIDDLE = { x: 15, z: PAINTING_DOORWAY.z } as const;
const RADIUS = 3.4;
const ROUND = 2 * Math.PI * RADIUS;
/** The round room's wall, clockwise from the north. */
const WALL: Frame = { ...MIDDLE, turn: NORTH, radius: RADIUS };
const SOUTH_ALONG = ROUND / 2;
const WEST_ALONG = (ROUND * 3) / 4;
/** Half the passage's width, and half the gallery doorway's, along the round wall. */
const PASSAGE_HALF = Math.asin(WIDTH / 2 / RADIUS) * RADIUS;
const DOORWAY_WIDTH = 2.2;
const DOORWAY_HEIGHT = 2.6;
const DOORWAY_HALF = Math.asin(DOORWAY_WIDTH / 2 / RADIUS) * RADIUS;

/** The knot, in the middle of the round room. */
export const PAINTED_KNOT_SPOT: FloorSpot = { ...MIDDLE, floor: FLOOR };
/** The gallery's own doorway, and the face of the gallery's north wall that it's in, which is straight. */
export const PAINTING_GALLERY_NORTH_Z = MIDDLE.z + RADIUS + 2 * WALL_THICKNESS;
export const PAINTING_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Painting', rooms: ROOMS, x: MIDDLE.x, z: MIDDLE.z + RADIUS, floor: FLOOR, facing: NORTH, width: DOORWAY_WIDTH, height: DOORWAY_HEIGHT,
});
/** The same doorway from this side, in the round wall, where the gallery's name is. */
const SIGNED_DOORWAY: Doorway = createDoorwayInWall({
    gallery: 'Painting', rooms: ROOMS, frame: WALL, along: SOUTH_ALONG, floor: FLOOR, width: DOORWAY_WIDTH, height: DOORWAY_HEIGHT,
});

const y: Extent = [FLOOR - 0.3, CEILING + 0.12];
const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: FLOOR, ceiling: CEILING, intoWallAtStart: 0.1, intoWallAtEnd: 0.31,
    parts: [{ frame: { x: START_X, z: MIDDLE.z - WIDTH / 2, turn: 0 }, length: 3.33, skylights: [{ x: [0.7, 2.7], z: [0.8, 2.2] }] }],
});
const DOME: Dome = { kind: 'dome', look: 'plaster', rooms: ROOMS, ...MIDDLE, radius: RADIUS, holeRadius: 0.8, base: CEILING, rise: 1.8 };
const picture = hangInCurve({
    // In the east, across from the way in
    spots: [{ artwork: OPTICAL_MOTION, fromLeft: ROUND / 4, pictureHeight: 1.3 }], frame: WALL, rooms: ROOMS, look: 'plaster', floor: FLOOR, ceiling: CEILING, hasLights: false,
});
const words = writeInCurve({
    frame: WALL, along: ROUND * 0.965, rooms: ROOMS, look: 'plaster', floor: FLOOR, width: 1.5,
    title: 'Painting',
    text: 'We usually see a painting long after it was finished, when the order of the work is difficult to make out. The pictures in this gallery are painted as you watch, in methods ranging from oils and watercolour to marbling and poured enamel. Each is left on view for a short time once it is complete, and then a new one is begun. No two are identical.',
});

export const PAINTING_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'painting-corridor',
        visibleRooms: ['painting-corridor', 'painting-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor', 'logic-corridor', 'lower-stairs'],
    },
    blocks: [
        ...passage.blocks,
        createSlab('oak', ROOMS, [8, START_X], createDoorwayOpening(PAINTING_DOORWAY).along, FLOOR),
        ...createDoorwayBlocks({ ...PAINTING_DOORWAY, rooms: ROOMS, x: START_X, facing: EAST }),
        // The gallery is on the other side of the south of it
        ...createWall({
            rooms: ['painting-corridor', 'painting-gallery'], frame: WALL, axis: 'x', along: [0, ROUND], lowSide: -WALL_THICKNESS, y,
            openings: [
                { along: [WEST_ALONG - PASSAGE_HALF, WEST_ALONG + PASSAGE_HALF], y: [FLOOR - 0.3, FLOOR + 3] },
                { along: [SOUTH_ALONG - DOORWAY_HALF, SOUTH_ALONG + DOORWAY_HALF], y: [FLOOR - 0.3, FLOOR + DOORWAY_HEIGHT] },
            ],
            skirtings: [{ side: 'high', floor: FLOOR }],
        }),
        // It reaches under the wall, to where the passage ends
        createSlab('oak', ROOMS, [0, ROUND], [-WALL_THICKNESS, RADIUS], FLOOR - 0.001, WALL),
        createSlab('oak', ROOMS, [MIDDLE.x - DOORWAY_WIDTH / 2, MIDDLE.x + DOORWAY_WIDTH / 2], [MIDDLE.z + 3.1, PAINTING_GALLERY_NORTH_Z], FLOOR - 0.002),
        // What fills the gap between the round wall and the gallery's straight one, on each side of the doorway and over it
        ...[-1, 1].map((side) => createBlock({
            look: 'plaster', rooms: ['painting-corridor', 'painting-gallery'], x: side < 0 ? [MIDDLE.x - 1.4, MIDDLE.x - 1.1] : [MIDDLE.x + 1.1, MIDDLE.x + 1.4],
            y: [FLOOR, FLOOR + DOORWAY_HEIGHT], z: [MIDDLE.z + 3.3, MIDDLE.z + RADIUS + WALL_THICKNESS + 0.01],
        })),
        createBlock({
            look: 'plaster', rooms: ['painting-corridor', 'painting-gallery'], x: [MIDDLE.x - 1.4, MIDDLE.x + 1.4], y: [FLOOR + DOORWAY_HEIGHT, FLOOR + DOORWAY_HEIGHT + 0.3],
            z: [MIDDLE.z + RADIUS + 0.02, MIDDLE.z + RADIUS + WALL_THICKNESS + 0.01],
        }),
        createPlinth(ROOMS, PAINTED_KNOT_SPOT),
        ...picture.panels,
        words.panel,
    ],
    walkingSurfaces: [
        ...passage.walkingSurfaces,
        createFloor([8, START_X + 0.05], createDoorwayOpening(PAINTING_DOORWAY).along, FLOOR),
        createFloor([0, ROUND], [-WALL_THICKNESS, RADIUS], FLOOR, WALL),
        createFloor([MIDDLE.x - DOORWAY_WIDTH / 2, MIDDLE.x + DOORWAY_WIDTH / 2], [MIDDLE.z + 3, PAINTING_GALLERY_NORTH_Z + 0.05], FLOOR),
    ],
    doorways: [SIGNED_DOORWAY],
    lamps: [{ x: MIDDLE.x + 0.4, y: FLOOR + 2.6, z: MIDDLE.z - 1.6, intensity: 5, range: 6 }],
    ceilingPanels: [],
    plants: [],
    artworks: picture.artworks,
    wallTexts: [words.wallText],
    curvedCeilings: [DOME],
    outsideSeenFrom: ['mathematics-corridor'],
    sculptureLabels: [{
        title: 'Painted Trefoil',
        text: 'The trefoil is the simplest knot there is. Its rope passes twice round the ring in one direction and three times in the other, and then joins its own beginning, so that it cannot be undone without a cut. The strokes laid over it are vermilion, cobalt, cadmium yellow, cream, viridian and rose.',
        ...placeLabel({ beside: PAINTED_KNOT_SPOT, facing: WEST }),
    }],
};
