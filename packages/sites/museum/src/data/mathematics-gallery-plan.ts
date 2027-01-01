import { type Artwork, CIRCLES, ENDLESS_FLOOR, ONE_LINE, PENROSE, PRIMES, SOAP_FILM, STARS, TIMES_TABLES, TWO_PENS } from '../artworks';
import type { Block, Extent } from './block';
import { NORTH, SOUTH, WALL_THICKNESS } from './constants';
import type { Dome } from './curved-ceiling';
import { createDoorwayBlocks, createDoorwayOpening } from './doorway';
import type { FloorPoint, Frame } from './frame';
import { createFloor, createRoundBench, createSlab } from './furniture';
import { MATHEMATICS_GALLERY_DOORWAY } from './mathematics-corridor-plan';
import type { FloorSpot, GalleryPlan, RoomId } from './room-plan';
import { placeLabel } from './sculpture-label';
import { createWall } from './wall';
import { hangOnTurnedWall } from './wall-spot';

// The Mathematics gallery has ten equal sides, with the doorway in one of
// them and an artwork on each of the others. Its ceiling folds up to an
// opening in the middle like a paper lampshade.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['mathematics-gallery'];
const SIDES = 10;
const SIDE = 4;
const TURN = (2 * Math.PI) / SIDES;
/** How far it is from the middle to the middle of each side, and to each corner. */
const TO_SIDE = SIDE / 2 / Math.tan(TURN / 2);
const TO_CORNER = SIDE / 2 / Math.sin(TURN / 2);
const MIDDLE: FloorPoint = { x: MATHEMATICS_GALLERY_DOORWAY.x, z: MATHEMATICS_GALLERY_DOORWAY.z + WALL_THICKNESS + TO_SIDE };
const WALL_HEIGHT = 3.8;
const ROOF_RISE = 2.2;
/** How high the steel bars are that cross the opening in the roof, which the sphere hangs from. */
export const MATHEMATICS_ROOF_BARS_HEIGHT = WALL_HEIGHT + ROOF_RISE + 0.06;
const NORTH_FACE_Z = MATHEMATICS_GALLERY_DOORWAY.z + WALL_THICKNESS;

/** The sphere that opens and closes, which hangs in the middle, from the opening in the roof. */
export const BREATHING_SPHERE_SPOT: FloorSpot = { ...MIDDLE, floor: 0 };

/** Clockwise from the doorway: lines on the left as the visitor comes in, tiled floors straight ahead, and numbers on the right. */
const ARTWORKS: readonly Artwork[] = [ONE_LINE, TWO_PENS, CIRCLES, STARS, PENROSE, ENDLESS_FLOOR, SOAP_FILM, TIMES_TABLES, PRIMES];
/** The frame of each side's wall, from the one with the doorway. Its x runs from left to right, for someone who faces the wall. */
const WALLS: readonly Frame[] = Array.from({ length: SIDES }, (_, i) => {
    const out = NORTH + i * TURN;
    const turn = out + Math.PI / 2;
    return {
        x: MIDDLE.x + Math.cos(out) * TO_SIDE - Math.cos(turn) * (SIDE / 2), z: MIDDLE.z + Math.sin(out) * TO_SIDE - Math.sin(turn) * (SIDE / 2), turn,
    };
});
const ROOF: Dome = {
    kind: 'dome', look: 'plaster', rooms: ROOMS, ...MIDDLE, radius: TO_CORNER, holeRadius: 1.5, base: WALL_HEIGHT, rise: ROOF_RISE, sides: SIDES, turn: NORTH + TURN / 2,
};
const y: Extent = [0, WALL_HEIGHT + 0.2];
/** The floor is round, and big enough to reach under the walls at the corners. */
const FLOOR_RADIUS = TO_CORNER + 0.05;
const DISC: Frame = { ...MIDDLE, turn: 0, radius: FLOOR_RADIUS };

export const MATHEMATICS_GALLERY_PLAN: GalleryPlan = {
    room: { id: 'mathematics-gallery', visibleRooms: ['mathematics-gallery', 'mathematics-corridor'] },
    blocks: [
        ...createWalls(),
        // A hair lower than the corridor's floor, which it reaches under
        createSlab('oak', ROOMS, [0, 2 * Math.PI * FLOOR_RADIUS], [0, FLOOR_RADIUS], -0.001, DISC),
        // The doorway's sill
        createSlab('oak', ROOMS, createDoorwayOpening(MATHEMATICS_GALLERY_DOORWAY).along, [MATHEMATICS_GALLERY_DOORWAY.z, NORTH_FACE_Z + 0.1], -0.002),
        ...createDoorwayBlocks({ ...MATHEMATICS_GALLERY_DOORWAY, rooms: ROOMS, z: NORTH_FACE_Z, facing: SOUTH }),
        ...createRoundBench(ROOMS, BREATHING_SPHERE_SPOT, 1.5),
    ],
    walkingSurfaces: [
        // Only as far as the corners, since the map shows it
        createFloor([0, 2 * Math.PI * TO_CORNER], [0, TO_CORNER], 0, { ...DISC, radius: TO_CORNER - 0.03 }),
        createFloor(createDoorwayOpening(MATHEMATICS_GALLERY_DOORWAY).along, [MATHEMATICS_GALLERY_DOORWAY.z - 0.05, NORTH_FACE_Z + 0.1], 0),
    ],
    doorways: [],
    lamps: [0, 1, 2].map((i) => {
        const angle = NORTH + ((i + 0.5) * 2 * Math.PI) / 3;
        return { x: MIDDLE.x + 2.6 * Math.cos(angle), y: 3, z: MIDDLE.z + 2.6 * Math.sin(angle), intensity: 8, range: 8 };
    }),
    ceilingPanels: [],
    plants: [],
    artworks: ARTWORKS.flatMap((artwork, i) => hangOnTurnedWall({ spots: [{ artwork, fromLeft: SIDE / 2 - 0.37 }], frame: WALLS[i + 1], floor: 0, ceiling: WALL_HEIGHT })),
    curvedCeilings: [ROOF],
    ribs: createRoofBars(),
    arrival: { x: MIDDLE.x, z: NORTH_FACE_Z + 1.2, floor: 0, heading: SOUTH },
    middle: MIDDLE,
    sculptureLabels: [{
        title: 'Expanding Sphere',
        text: 'Six hoops open together to about three times their closed width. Each is made of pairs of bars that cross like scissors. Ordinary scissors of this kind open in a straight line, but a bend in every bar keeps the hoop round at any size. The American designer Chuck Hoberman patented structures that work like this in 1990 and 1991.',
        ...placeLabel({ beside: BREATHING_SPHERE_SPOT, facing: NORTH, reach: 1.5 }),
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createWalls(): Block[] {
    return WALLS.flatMap((frame, i) => (i === 0
        // The corridor is on the other side of this one, and its floor plan is square on, so it needs no frame
        ? createWall({
                rooms: ['mathematics-corridor', 'mathematics-gallery'], axis: 'x', along: [MIDDLE.x - SIDE / 2 - 0.1, MIDDLE.x + SIDE / 2 + 0.1], lowSide: MATHEMATICS_GALLERY_DOORWAY.z, y,
                openings: [createDoorwayOpening(MATHEMATICS_GALLERY_DOORWAY)], skirtings: [{ side: 'high', floor: 0, along: [MIDDLE.x - SIDE / 2, MIDDLE.x + SIDE / 2] }],
            })
        : createWall({ rooms: ROOMS, frame, axis: 'x', along: [-0.1, SIDE + 0.1], lowSide: -WALL_THICKNESS, y, skirtings: [{ side: 'high', floor: 0, along: [0, SIDE] }] })));
}

/** Creates the steel round the opening in the roof, and across it. */
function createRoofBars(): GalleryPlan['ribs'] {
    const corner = (i: number): readonly [number, number, number] => {
        const angle = NORTH + TURN / 2 + i * TURN;
        return [MIDDLE.x + 1.5 * Math.cos(angle), MATHEMATICS_ROOF_BARS_HEIGHT, MIDDLE.z + 1.5 * Math.sin(angle)];
    };
    return [
        { rooms: ROOMS, radius: 0.04, points: Array.from({ length: SIDES + 1 }, (_, i) => corner(i)) },
        ...Array.from({ length: SIDES / 2 }, (_, i) => ({ rooms: ROOMS, radius: 0.025, points: [corner(i), corner(i + SIDES / 2)] })),
    ];
}
