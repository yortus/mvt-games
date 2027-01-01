import { type Block, createBlock, type Extent } from './block';
import { EAST, LOWER_FLOOR, NORTH, SOUTH, WALL_THICKNESS } from './constants';
import { type FloorPoint, type Frame, toMuseum } from './frame';
import { createSlab } from './furniture';
import { SOUND_DOORWAY, SOUND_HEADING } from './lower-hall-plan';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';

// The passage to the Sound gallery. It leaves the Lower Hall to the north
// east, and bends right twice, until it goes due south into the middle of the
// oval room's long side. Between the bends, a row of pendulums hangs in a
// niche on the left.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['sound-corridor'];
const FLOOR = LOWER_FLOOR;
const WIDTH = 2.2;
const CEILING = FLOOR + 2.9;
/** How long each straight part is, and how far each bend's middle is from the middle of the passage. */
const FIRST_LENGTH = 5;
const FIRST_BEND = 4;
const SECOND_LENGTH = 4.6;
const SECOND_BEND = 1.95;

// The middle of the passage, from one part to the next. The hall's wall is round, so the passage starts a little way inside it
const start = step(SOUND_DOORWAY, SOUND_HEADING, WALL_THICKNESS - 0.08);
const firstBendStart = step(start, SOUND_HEADING, FIRST_LENGTH);
const firstBendMiddle = step(firstBendStart, SOUND_HEADING + Math.PI / 2, FIRST_BEND);
const secondStart = step(firstBendMiddle, NORTH, FIRST_BEND);
const secondBendStart = step(secondStart, EAST, SECOND_LENGTH);
const secondBendMiddle = step(secondBendStart, SOUTH, SECOND_BEND);
/** Where the passage ends, in the middle of the doorway's wall. */
export const SOUND_PASSAGE_END: FloorPoint = step(secondBendMiddle, EAST, SECOND_BEND);

/** The niche, by how far along the straight part it reaches, and how deep and how high it is. */
const NICHE: Extent = [0.65, 3.95];
const NICHE_DEPTH = 1.25;
const NICHE_HEIGHT = 2.62;
const STAND_HEIGHT = 0.34;
/** How thick its walls are. The sun's shadow isn't sharp enough to stop at a thin one, and would leave a bright line in the corners. */
const NICHE_WALL = 0.5;
const wallZ = secondStart.z - WIDTH / 2;
const nicheX: Extent = [secondStart.x + NICHE[0], secondStart.x + NICHE[1]];
const nicheMiddleX = (nicheX[0] + nicheX[1]) / 2;

/** The row of pendulums: the middle of the niche's stand, on the floor. */
export const PENDULUM_ROW_SPOT: FloorSpot = { x: nicheMiddleX, z: wallZ - WALL_THICKNESS - NICHE_DEPTH / 2 + 0.12, floor: FLOOR };
/** The heights of the niche's stand and of its ceiling, above the floor. */
export const PENDULUM_ROW_HEIGHTS = { stand: STAND_HEIGHT, ceiling: NICHE_HEIGHT } as const;
/** How far each pendulum is from the next. */
export const PENDULUM_GAP = 0.3;
/** The rooms that the pendulums are heard in. The gallery's own pictures are heard in the gallery. */
export const PENDULUM_ROW_ROOMS: readonly RoomId[] = ['sound-corridor', 'lower-hall'];

const passage = createPassage({
    rooms: ROOMS, width: WIDTH, floor: FLOOR, ceiling: CEILING, intoWallAtStart: 0.15,
    parts: [
        { frame: { ...step(start, SOUND_HEADING - Math.PI / 2, WIDTH / 2), turn: SOUND_HEADING }, length: FIRST_LENGTH, light: { along: [0.8, FIRST_LENGTH], across: [0.08, 0.16] } },
        { frame: createBend(firstBendMiddle, FIRST_BEND, SOUND_HEADING), length: (EAST - SOUND_HEADING) * (FIRST_BEND + WIDTH / 2), light: { along: [0, (EAST - SOUND_HEADING) * (FIRST_BEND + WIDTH / 2)], across: [0.08, 0.16] } },
        { frame: { x: secondStart.x, z: wallZ, turn: EAST }, length: SECOND_LENGTH, nearOpenings: [{ along: NICHE, y: [FLOOR - 0.3, FLOOR + NICHE_HEIGHT] }] },
        { frame: createBend(secondBendMiddle, SECOND_BEND, EAST), length: (Math.PI / 2) * (SECOND_BEND + WIDTH / 2), light: { along: [0.4, 4.1], across: [0.08, 0.16] } },
    ],
});

export const SOUND_CORRIDOR_PLAN: RoomPlan = {
    room: { id: 'sound-corridor', visibleRooms: ['sound-corridor', 'sound-gallery', 'lower-hall', 'pixels-corridor', 'machines-corridor'] },
    blocks: [...passage.blocks, ...createNiche()],
    walkingSurfaces: passage.walkingSurfaces,
    doorways: [],
    lamps: [
        { x: nicheMiddleX, y: FLOOR + 2.4, z: wallZ - 0.1, intensity: 8, range: 5.5 },
        { ...step(start, SOUND_HEADING, 3), y: FLOOR + 2.4, intensity: 5, range: 6 },
    ],
    ceilingPanels: [],
    plants: [],
    artworks: [],
    wallTexts: [{
        title: 'Sound',
        text: 'Sound cannot be seen, but people have long looked for ways to make it draw. In 1857 Édouard-Léon Scott de Martinville, of Paris, patented a machine that traced a voice as a wavy line on paper blackened with soot. He never meant the line to be played back. The pictures in this gallery draw sounds too, and here you can hear them as they do it. Each is silent until someone stands in front of it. If the museum is quiet, the sound can be turned on from the menu.',
        x: nicheMiddleX, y: FLOOR + 1.62, z: wallZ + WIDTH, facing: NORTH, width: 1.5,
    }],
    sculptureLabels: [{
        title: 'Ten Pendulums',
        text: 'The longest pendulum swings 24 times a minute, and each of the others once more than its neighbour. They fall out of step, form waves and pairs, and after a minute they are back together. The physicist Ernst Mach built a row like it in Prague in about 1867. The bars were added here. Press the pendulums to start them again.',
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

/** Returns the frame of a bend to the right, from its outer side. `heading` is the way that a visitor is going as they reach it. */
function createBend(middle: FloorPoint, radius: number, heading: number): Frame {
    return { ...middle, turn: heading - Math.PI / 2, radius: radius + WIDTH / 2 };
}

/** Creates the niche in the wall: a stand that keeps visitors out, dark walls behind it, and a ceiling. */
function createNiche(): Block[] {
    const back = wallZ - WALL_THICKNESS - NICHE_DEPTH;
    const [west, east] = nicheX;
    const y: Extent = [FLOOR, FLOOR + NICHE_HEIGHT];
    const createPart = (look: 'petrol' | 'dark', x: Extent, height: Extent, z: Extent): Block => createBlock({ look, rooms: ROOMS, x, y: height, z });
    return [
        createPart('petrol', [west - NICHE_WALL, east + NICHE_WALL], y, [back - NICHE_WALL, back]),
        createPart('petrol', [west - NICHE_WALL, west], y, [back, wallZ - WALL_THICKNESS]),
        createPart('petrol', [east, east + NICHE_WALL], y, [back, wallZ - WALL_THICKNESS]),
        createPart('petrol', [west - NICHE_WALL, east + NICHE_WALL], [y[1], y[1] + NICHE_WALL], [back - NICHE_WALL, wallZ - WALL_THICKNESS]),
        createPart('dark', [west, east], [FLOOR, FLOOR + STAND_HEIGHT], [back, wallZ - 0.02]),
        // The stand is set back a little from the wall, so the passage's floor carries on under it
        createSlab('oak', ROOMS, nicheX, [wallZ - WALL_THICKNESS, wallZ], FLOOR),
    ];
}
