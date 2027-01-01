import { SECOND_DAY, WHEELS } from '../artworks';
import { MATHEMATICS_DOORWAY } from './atrium-plan';
import { EAST, NORTH } from './constants';
import { createDoorway, createDoorwayBlocks, createDoorwayOpening, type Doorway } from './doorway';
import { type Frame, toMuseum } from './frame';
import { createBench, createFloor, createPlinth, createSlab } from './furniture';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { placeLabel } from './sculpture-label';
import type { WallOpening } from './wall';
import { hangOnWall } from './wall-spot';

// The corridor to the Mathematics gallery, east of the atrium. It runs
// straight along the garden, and then sweeps round to the south in a quarter
// of a circle. Tall windows light it all the way.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['mathematics-corridor'];
const WIDTH = 3;
const CEILING = 3.4;
const START_X = 8.3;
const NORTH_Z = -2;
const SOUTH_Z = NORTH_Z + WIDTH;
/** The straight part, and the bend, whose outer wall carries on from the north one. */
const STRAIGHT: Frame = { x: START_X, z: NORTH_Z, turn: 0 };
const STRAIGHT_LENGTH = 9.7;
const RADIUS = 9.5;
const BEND: Frame = { x: START_X + STRAIGHT_LENGTH, z: NORTH_Z + RADIUS, turn: -Math.PI / 2, radius: RADIUS };
const BEND_LENGTH = (Math.PI / 2) * RADIUS;
/** The gallery's own doorway, at the end. */
export const MATHEMATICS_GALLERY_DOORWAY: Doorway = createDoorway({
    gallery: 'Mathematics', rooms: ROOMS, x: BEND.x + RADIUS - WIDTH / 2, z: BEND.z, facing: NORTH, width: 1.8,
});

/** The sculptures: one on the way, and two round the bend. */
export const STRAIGHT_RODS_SPOT: FloorSpot = { x: 17, z: -1.15, floor: 0 };
export const TWISTING_SURFACE_SPOT: FloorSpot = { ...toMuseum(BEND, 6.2, 2.15, { x: 0, z: 0 }), floor: 0 };
export const MOBIUS_BAND_SPOT: FloorSpot = { ...toMuseum(BEND, 12.2, 0.85, { x: 0, z: 0 }), floor: 0 };

const listWindows = (alongs: readonly number[]): WallOpening[] => alongs.map((along) => ({ along: [along - 0.75, along + 0.75], y: [0.6, 2.9] }));
const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: 0, ceiling: CEILING,
    parts: [
        { frame: STRAIGHT, length: STRAIGHT_LENGTH, nearOpenings: listWindows([1.8, 4.1, 6.4]) },
        { frame: BEND, length: BEND_LENGTH, nearOpenings: listWindows([1.6, 3.9, 6.2, 8.5, 10.8]) },
    ],
});

export const MATHEMATICS_CORRIDOR_PLAN: RoomPlan = {
    room: {
        id: 'mathematics-corridor',
        visibleRooms: ['mathematics-corridor', 'mathematics-gallery', 'atrium', 'entrance', 'chaos-corridor', 'nature-corridor', 'night-corridor', 'lower-stairs'],
    },
    blocks: [
        ...passage.blocks,
        // The floor reaches through the doorway from the atrium, and the doorway's surround is on this side too
        createSlab('oak', ROOMS, [8, START_X], createDoorwayOpening(MATHEMATICS_DOORWAY).along, 0),
        ...createDoorwayBlocks({ ...MATHEMATICS_DOORWAY, rooms: ROOMS, x: START_X, facing: EAST }),
        ...createDoorwayBlocks(MATHEMATICS_GALLERY_DOORWAY),
        ...[STRAIGHT_RODS_SPOT, TWISTING_SURFACE_SPOT, MOBIUS_BAND_SPOT].map((spot) => createPlinth(ROOMS, spot)),
        // Between two windows, facing the pictures
        ...createBench(ROOMS, { x: 13.55, z: NORTH_Z + 0.36, floor: 0 }, 'x'),
    ],
    walkingSurfaces: [...passage.walkingSurfaces, createFloor([8, START_X + 0.05], createDoorwayOpening(MATHEMATICS_DOORWAY).along, 0)],
    doorways: [MATHEMATICS_GALLERY_DOORWAY],
    lamps: [{ x: 13.4, y: 2.8, z: -0.5, intensity: 5, range: 6 }, { ...toMuseum(BEND, 10, 1.5, { x: 0, z: 0 }), y: 2.8, intensity: 5, range: 7 }],
    ceilingPanels: [],
    plants: [],
    artworks: hangOnWall({
        // Someone who faces this wall has the atrium on their right
        spots: [{ artwork: WHEELS, fromLeft: 1.2, pictureHeight: 1.31 }, { artwork: SECOND_DAY, fromLeft: 4.1, pictureHeight: 1.7, middleHeight: 1.62 }],
        leftEnd: { x: BEND.x, z: SOUTH_Z }, facing: NORTH, floor: 0, ceiling: CEILING, hasLights: false,
    }),
    wallTexts: [{
        title: 'Mathematics',
        text: 'Many of the curves and patterns in this gallery were first described on paper, often by people who had to imagine what a finished drawing would look like. Some of the ideas are very old. Star patterns were being laid out with compass and ruler a thousand years ago, and the prime numbers were studied in ancient Greece. Others, including the Penrose tiling, date from the last hundred years.',
        x: 10.4, y: 1.62, z: SOUTH_Z, facing: NORTH, width: 1.5,
    }],
    sculptureLabels: [{
        title: 'Hyperboloid of Straight Rods',
        text: 'Every rod here is straight, although together they form a curved waist. Christopher Wren proved in 1669 that this surface can be made of straight lines, after noticing a round wicker basket woven from straight canes. The Russian engineer Vladimir Shukhov built a water tower on the same principle in 1896, and many cooling towers share its shape.',
        ...placeLabel({ beside: STRAIGHT_RODS_SPOT, facing: (3 * Math.PI) / 4 }),
    }, {
        title: 'Helicoid and Catenoid',
        text: 'The spiral ramp is a helicoid and the waisted tube is a catenoid. A soap film will take either shape if it is given the right frame. One can be bent into the other without any part of the surface being stretched or torn, as it is here. Leonhard Euler described the catenoid in 1744 and Jean Baptiste Meusnier the helicoid in 1776.',
        ...placeLabel({ beside: TWISTING_SURFACE_SPOT, facing: BEND.turn + 6.2 / RADIUS - Math.PI / 4 }),
    }, {
        title: 'Möbius Band',
        text: 'A strip has been given half a turn and its ends joined. It now has a single side and a single edge, which is picked out in brass. August Möbius and Johann Listing, both working in Germany, came upon it separately in 1858. Conveyor belts have been made in this way so that they wear evenly.',
        ...placeLabel({ beside: MOBIUS_BAND_SPOT, facing: BEND.turn + 12.2 / RADIUS - (3 * Math.PI) / 4 }),
    }],
};
