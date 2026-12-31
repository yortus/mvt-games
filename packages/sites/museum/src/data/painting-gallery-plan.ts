import { BALANCE, BRUSHWORK, DOTS, DRIPS, INK_WASH, LANDSCAPE, MARBLING, WET_PAPER } from '../artworks';
import { createBlock, type Extent } from './block';
import { EAST, FIRST_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import type { Vault } from './curved-ceiling';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import { createBench, createColumn, createFloor, createPlinth, createSlab } from './furniture';
import { PAINTING_GALLERY_DOORWAY, PAINTING_GALLERY_NORTH_Z } from './painting-corridor-plan';
import type { FloorSpot, GalleryPlan, RoomId } from './room-plan';
import { placeLabel } from './sculpture-label';
import { createWall } from './wall';
import { hangOnWall } from './wall-spot';

// The Painting gallery is a long gallery, as in a palace: 20 m from end to
// end, under a ceiling like half a barrel, with daylight along the top of it.
// It has green walls and gilt frames, and the largest picture hangs at the
// far end. It stands on pillars in the garden.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['painting-gallery'];
const FLOOR = FIRST_FLOOR;
const HALF_WIDTH = 3.7;
const WEST_X = PAINTING_GALLERY_DOORWAY.x - HALF_WIDTH;
const EAST_X = PAINTING_GALLERY_DOORWAY.x + HALF_WIDTH;
const NORTH_Z = PAINTING_GALLERY_NORTH_Z;
const SOUTH_Z = NORTH_Z + 20;
const WALL_TOP = FLOOR + 3.2;
const VAULT_RISE = 1.9;

/** The brush stroke, half way along. */
export const BRUSH_STROKE_SPOT: FloorSpot = { x: PAINTING_GALLERY_DOORWAY.x, z: NORTH_Z + 9.8, floor: FLOOR };

const VAULT: Vault = {
    kind: 'vault', look: 'plaster', rooms: ROOMS, x: [WEST_X, EAST_X], z: [NORTH_Z - 0.2, SOUTH_Z + 0.2], base: WALL_TOP, rise: VAULT_RISE,
    openings: [1.2, 5.9, 10.6, 15.3].map((from) => ({ along: [NORTH_Z + from, NORTH_Z + from + 3.5], up: [0.44, 0.56] })),
};
const PLACE = { floor: FLOOR, ceiling: FLOOR + 4, hasGiltFrames: true };
const y: Extent = [FLOOR - 0.35, WALL_TOP + 0.1];
/** The two ends reach up to close the vault. */
const END_Y: Extent = [FLOOR - 0.35, WALL_TOP + VAULT_RISE + 0.12];

export const PAINTING_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'painting-gallery', visibleRooms: ['painting-gallery', 'painting-corridor', 'atrium'] },
    blocks: [
        ...createWall({ rooms: ROOMS, axis: 'z', along: [NORTH_Z, SOUTH_Z], lowSide: WEST_X - WALL_THICKNESS, y, look: 'green', skirtings: [{ side: 'high', floor: FLOOR }] }),
        ...createWall({ rooms: ROOMS, axis: 'z', along: [NORTH_Z, SOUTH_Z], lowSide: EAST_X, y, look: 'green', skirtings: [{ side: 'low', floor: FLOOR }] }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [WEST_X - WALL_THICKNESS, EAST_X + WALL_THICKNESS], lowSide: SOUTH_Z, y: END_Y, look: 'green', skirtings: [{ side: 'low', floor: FLOOR, along: [WEST_X, EAST_X] }],
        }),
        ...createWall({
            rooms: ROOMS, axis: 'x', along: [WEST_X - WALL_THICKNESS, EAST_X + WALL_THICKNESS], lowSide: NORTH_Z - WALL_THICKNESS, y: END_Y, look: 'green',
            openings: [createDoorwayOpening(PAINTING_GALLERY_DOORWAY)], skirtings: [{ side: 'high', floor: FLOOR, along: [WEST_X, EAST_X] }],
        }),
        // A moulding along the foot of the vault
        ...[[WEST_X, WEST_X + 0.07], [EAST_X - 0.07, EAST_X]].map((x) => createBlock({ look: 'trim', rooms: ROOMS, x: [x[0], x[1]], y: [WALL_TOP - 0.14, WALL_TOP + 0.02], z: [NORTH_Z, SOUTH_Z], isPassable: true })),
        createSlab('oak', ROOMS, [WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR),
        ...createDoorwayBlocks({ ...PAINTING_GALLERY_DOORWAY, rooms: ROOMS, z: NORTH_Z, facing: SOUTH }),
        ...[5.2, 14.6].flatMap((out) => createBench(ROOMS, { x: PAINTING_GALLERY_DOORWAY.x, z: NORTH_Z + out, floor: FLOOR }, 'z')),
        createPlinth(ROOMS, BRUSH_STROKE_SPOT),
        ...[2, 7.3, 12.6, 18].flatMap((out) => [WEST_X + 0.5, EAST_X - 0.5].map((x) => createColumn(ROOMS, { x, z: NORTH_Z + out, floor: 0 }, FLOOR - 0.3, 0.17))),
    ],
    walkingSurfaces: [createFloor([WEST_X, EAST_X], [NORTH_Z, SOUTH_Z], FLOOR)],
    doorways: [],
    lamps: [3.4, 10, 16.6].map((out) => ({ x: PAINTING_GALLERY_DOORWAY.x, y: FLOOR + 2, z: NORTH_Z + out, intensity: 7, range: 9 })),
    ceilingPanels: [],
    plants: [],
    // Clockwise from the doorway, as a visitor would go round who starts on the left
    artworks: [
        ...hangOnWall({
            spots: [BRUSHWORK, MARBLING, DOTS, INK_WASH].map((artwork, i) => ({ artwork, fromLeft: 2.4 + i * 4.75, pictureHeight: 1.45 })),
            leftEnd: { x: EAST_X, z: NORTH_Z }, facing: WEST, ...PLACE,
        }),
        ...hangOnWall({ spots: [{ artwork: LANDSCAPE, fromLeft: HALF_WIDTH - 0.37, pictureHeight: 1.9, middleHeight: 1.7 }], leftEnd: { x: EAST_X, z: SOUTH_Z }, facing: NORTH, ...PLACE }),
        ...hangOnWall({
            spots: [WET_PAPER, DRIPS, BALANCE].map((artwork, i) => ({ artwork, fromLeft: 3.2 + i * 6.3 })),
            leftEnd: { x: WEST_X, z: SOUTH_Z }, facing: EAST, ...PLACE,
        }),
    ],
    curvedCeilings: [VAULT],
    arrival: { x: PAINTING_GALLERY_DOORWAY.x, z: NORTH_Z + 1.2, floor: FLOOR, heading: SOUTH },
    middle: { x: PAINTING_GALLERY_DOORWAY.x, z: (NORTH_Z + SOUTH_Z) / 2 },
    outsideSeenFrom: ['mathematics-corridor'],
    sculptureLabels: [{
        title: 'Single Brush Stroke',
        text: 'A loaded brush leaves a solid band of colour, which breaks into streaks as each hair runs dry. Chinese calligraphers call the effect feibai, or flying white, and have valued it for some eighteen hundred years. By tradition it was the scholar Cai Yong who first adopted it, after watching workmen whitewash a wall.',
        ...placeLabel({ beside: BRUSH_STROKE_SPOT, facing: NORTH }),
    }],
};
