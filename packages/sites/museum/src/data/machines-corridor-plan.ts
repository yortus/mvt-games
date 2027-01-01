import { type Block, type BlockLook, createBlock, type Extent } from './block';
import { LOWER_FLOOR, NORTH, SOUTH, WALL_THICKNESS, WEST } from './constants';
import { type FloorPoint, toMuseum } from './frame';
import { createSlab } from './furniture';
import { MACHINES_DOORWAY, MACHINES_HEADING } from './lower-hall-plan';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';

// The passage to the Machines gallery. It leaves the Lower Hall to the south
// west, between the ways to Pixels and Illusions, and bends right until it
// goes west. A wave machine stands in a niche on the right. Then the passage
// bends left, to go south into one of the gaps in the gallery's wall.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['machines-corridor'];
const FLOOR = LOWER_FLOOR;
const WIDTH = 2.2;
const CEILING = FLOOR + 2.9;
/** How long each straight part is, and how far each bend's middle is from the middle of the passage. */
const FIRST_LENGTH = 2.3;
const FIRST_BEND = 3;
const SECOND_LENGTH = 7.2;
const SECOND_BEND = 1.95;

// The middle of the passage, from one part to the next. The hall's wall is round, so the passage starts a little way inside it
const start = step(MACHINES_DOORWAY, MACHINES_HEADING, WALL_THICKNESS - 0.08);
const firstBendStart = step(start, MACHINES_HEADING, FIRST_LENGTH);
const firstBendMiddle = step(firstBendStart, MACHINES_HEADING + Math.PI / 2, FIRST_BEND);
const secondStart = step(firstBendMiddle, SOUTH, FIRST_BEND);
const secondBendStart = step(secondStart, WEST, SECOND_LENGTH);
const secondBendMiddle = step(secondBendStart, SOUTH, SECOND_BEND);
/** Where the passage ends, in the middle of the doorway's wall. */
export const MACHINES_PASSAGE_END: FloorPoint = step(secondBendMiddle, WEST, SECOND_BEND);
const TURN_WEST = WEST - MACHINES_HEADING;

/** The niche, by how far along the straight part it reaches, and how deep and how high it is. */
const NICHE: Extent = [1.35, 5.35];
const NICHE_DEPTH = 0.95;
const NICHE_HEIGHT = 2.62;
const STAND_HEIGHT = 0.72;
/** How thick its walls are. The sun's shadow isn't sharp enough to stop at a thin one, and would leave a bright line in the corners. */
const NICHE_WALL = 0.5;
/** The north wall of the straight part, and the niche from its west end to its east end. */
const wallZ = secondStart.z - WIDTH / 2;
const nicheX: Extent = [secondStart.x - NICHE[1], secondStart.x - NICHE[0]];
const nicheMiddleX = (nicheX[0] + nicheX[1]) / 2;

/** The wave machine: the middle of the niche's stand, on the floor. */
export const WAVE_MACHINE_SPOT: FloorSpot = { x: nicheMiddleX, z: wallZ - WALL_THICKNESS - NICHE_DEPTH / 2 + 0.16, floor: FLOOR };
/** How high the niche's stand is above the floor. */
export const WAVE_MACHINE_STAND_HEIGHT = STAND_HEIGHT;
/** How far each rod is from the next. */
export const ROD_GAP = 0.056;

const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: FLOOR, ceiling: CEILING, floorLook: 'slate', intoWallAtStart: 0.15,
    parts: [
        { frame: { ...step(start, MACHINES_HEADING - Math.PI / 2, WIDTH / 2), turn: MACHINES_HEADING }, length: FIRST_LENGTH, light: { along: [0.6, FIRST_LENGTH], across: [0.08, 0.16] } },
        { frame: { ...firstBendMiddle, turn: MACHINES_HEADING - Math.PI / 2, radius: FIRST_BEND + WIDTH / 2 }, length: TURN_WEST * (FIRST_BEND + WIDTH / 2), light: { along: [0, TURN_WEST * (FIRST_BEND + WIDTH / 2)], across: [0.08, 0.16] } },
        // Its near side is on the left here, so the niche is in the far one
        { frame: { x: secondStart.x, z: wallZ + WIDTH, turn: WEST }, length: SECOND_LENGTH, farOpenings: [{ along: NICHE, y: [FLOOR - 0.3, FLOOR + NICHE_HEIGHT] }], light: { along: [0, SECOND_LENGTH], across: [0.08, 0.16] } },
        // A bend to the left. Its outer side is on the right, so its frame runs back toward the hall
        { frame: { ...secondBendMiddle, turn: WEST, radius: SECOND_BEND + WIDTH / 2 }, length: (Math.PI / 2) * (SECOND_BEND + WIDTH / 2) },
    ],
});

export const MACHINES_CORRIDOR_PLAN: RoomPlan = {
    room: { id: 'machines-corridor', visibleRooms: ['machines-corridor', 'machines-gallery', 'lower-hall', 'lower-stairs', 'sound-corridor'] },
    blocks: [...passage.blocks, ...createNiche()],
    walkingSurfaces: passage.walkingSurfaces,
    doorways: [],
    lamps: [
        { x: nicheMiddleX, y: FLOOR + 2.4, z: wallZ - 0.1, intensity: 9, range: 5.5 },
        { ...step(start, MACHINES_HEADING, 2.2), y: FLOOR + 2.4, intensity: 5, range: 6 },
    ],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [{
        title: 'Machines',
        text: 'Most machines are put together from a few simple parts: the wheel, the lever, the crank, the cam and the spring. The skill is in how they are joined, and that is usually hidden inside a case. In this gallery the case has been left off. Every machine here can be worked by hand, and some can be altered to see what then goes wrong. The room has the shape of a gear wheel, and the pictures hang in the gaps between its teeth.',
        x: nicheMiddleX, y: FLOOR + 1.62, z: wallZ + WIDTH, facing: NORTH, width: 1.5,
    }],
    sculptureLabels: [{
        title: 'Wave Machine',
        text: 'Sixty-one brass rods are fixed across a thin steel wire. Tip any one of them, and the twist passes along the wire from rod to rod. A wave comes back upside down from the end that is clamped, and the right way up from the end that is free. The physicist John Shive designed the first machine of this kind at Bell Laboratories, for teaching.',
        x: nicheX[1] + 0.3, z: wallZ + 0.24, floor: FLOOR, facing: SOUTH,
    }],
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the place that's `distance` metres from another, going `heading`. */
function step({ x, z }: FloorPoint, heading: number, distance: number): FloorPoint {
    return toMuseum({ x, z, turn: heading }, distance, 0, { x: 0, z: 0 });
}

/** Creates the niche in the wall: a stand that keeps visitors out, dark walls behind it, and a ceiling. */
function createNiche(): Block[] {
    const back = wallZ - WALL_THICKNESS - NICHE_DEPTH;
    const [west, east] = nicheX;
    const y: Extent = [FLOOR, FLOOR + NICHE_HEIGHT];
    const createPart = (look: BlockLook, x: Extent, height: Extent, z: Extent): Block => createBlock({ look, rooms: ROOMS, x, y: height, z });
    return [
        createPart('petrol', [west - NICHE_WALL, east + NICHE_WALL], y, [back - NICHE_WALL, back]),
        createPart('petrol', [west - NICHE_WALL, west], y, [back, wallZ - WALL_THICKNESS]),
        createPart('petrol', [east, east + NICHE_WALL], y, [back, wallZ - WALL_THICKNESS]),
        createPart('petrol', [west - NICHE_WALL, east + NICHE_WALL], [y[1], y[1] + NICHE_WALL], [back - NICHE_WALL, wallZ - WALL_THICKNESS]),
        createPart('dark', [west, east], [FLOOR, FLOOR + STAND_HEIGHT], [back, wallZ - 0.02]),
        // The stand is set back a little from the wall, so the passage's floor carries on under it
        createSlab('slate', ROOMS, nicheX, [wallZ - WALL_THICKNESS, wallZ], FLOOR),
    ];
}
