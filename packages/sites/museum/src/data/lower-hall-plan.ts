import type { Block } from './block';
import { LOWER_FLOOR, SOUTH, WALL_THICKNESS } from './constants';
import type { CurvedCeiling } from './curved-ceiling';
import { createDoorwayBlocks, createDoorwayInWall, createDoorwayOpening, type Doorway } from './doorway';
import { type Frame, toMuseum } from './frame';
import { createColumn, createFloor, createPlantBlock, createRoundBench, createSlab } from './furniture';
import { GLASS_FLOOR, LOWER_HALL_RADIUS, SHAFT_FOOT } from './glass-floor-plan';
import { createPassage } from './passage';
import type { FloorSpot, RoomId, RoomPlan } from './room-plan';
import { createWall } from './wall';
import { writeInCurve } from './wall-spot';

// The Lower Hall is a round, domed hall under the atrium. At the top of its
// dome is the atrium's glass floor, so daylight falls into the middle of it,
// and a visitor can look up through the glass to the hanging spheres and the
// roof. Its five ways out go to the stairs up to the atrium in the north, to
// Pixels in the west, to Machines in the south west, to Sound in the north
// east, and round a curved passage to Illusions in the south east.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['lower-hall'];
const FLOOR = LOWER_FLOOR;
const RADIUS = LOWER_HALL_RADIUS;
const MIDDLE = { x: GLASS_FLOOR.x, z: GLASS_FLOOR.z } as const;
/** Its wall, clockwise from the south. */
export const LOWER_HALL_WALL: Frame = { ...MIDDLE, turn: SOUTH, radius: RADIUS };
const WALL_LENGTH = 2 * Math.PI * RADIUS;
/** Where the wall stops, and the dome starts. */
const DOME_FOOT = FLOOR + 3.3;
const DOME_HOLE = GLASS_FLOOR.radius;
/** How high it would rise without the hole. A round dome with a hole in it stops short of that. */
const DOME_RISE = (SHAFT_FOOT - DOME_FOOT) / Math.sqrt(1 - (DOME_HOLE / RADIUS) ** 2);

/** The way to each place, by how far round from the south it is. */
const MACHINES_ANGLE = Math.PI / 3;
const PIXELS_ANGLE = Math.PI / 2;
const STAIRS_ANGLE = Math.PI;
const SOUND_ANGLE = (4 * Math.PI) / 3;
const ILLUSIONS_ANGLE = (5 * Math.PI) / 3;
const DOORWAY_SIZE = { width: 1.8, height: 2.4, floor: FLOOR } as const;
export const MACHINES_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Machines', rooms: ROOMS, frame: LOWER_HALL_WALL, along: MACHINES_ANGLE * RADIUS, ...DOORWAY_SIZE });
export const PIXELS_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Pixels', rooms: ROOMS, frame: LOWER_HALL_WALL, along: PIXELS_ANGLE * RADIUS, ...DOORWAY_SIZE });
const STAIRS_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Atrium', rooms: ROOMS, frame: LOWER_HALL_WALL, along: STAIRS_ANGLE * RADIUS, ...DOORWAY_SIZE });
const ILLUSIONS_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Illusions', rooms: ROOMS, frame: LOWER_HALL_WALL, along: ILLUSIONS_ANGLE * RADIUS, ...DOORWAY_SIZE });
export const SOUND_DOORWAY: Doorway = createDoorwayInWall({ gallery: 'Sound', rooms: ROOMS, frame: LOWER_HALL_WALL, along: SOUND_ANGLE * RADIUS, ...DOORWAY_SIZE });
/** The ways that the passages to Machines and Sound leave the hall: straight out from the middle. */
export const MACHINES_HEADING = SOUTH + MACHINES_ANGLE;
export const SOUND_HEADING = SOUTH + SOUND_ANGLE - 2 * Math.PI;
const DOORWAYS: readonly Doorway[] = [MACHINES_DOORWAY, PIXELS_DOORWAY, STAIRS_DOORWAY, SOUND_DOORWAY, ILLUSIONS_DOORWAY];

/** How far out from the middle the passage starts: a little way inside the wall, which is round. */
const PASSAGE_START = RADIUS + WALL_THICKNESS - 0.08;
const PASSAGE_CEILING = FLOOR + 2.7;

/** The passage's end at the north wall of the hall outside Illusions: where that wall's far face is, and from where to where along it. */
export const ILLUSIONS_PASSAGE_END = { z: 4.6, x: [6.35, 8.25] } as const;
const PASSAGE_WIDTH = ILLUSIONS_PASSAGE_END.x[1] - ILLUSIONS_PASSAGE_END.x[0];
/** It leaves the hall straight out from the middle, and bends right by this much until it goes due south. */
const BEND = 2 * Math.PI - ILLUSIONS_ANGLE;
const bendMiddle = findBend();
const BEND_FRAME: Frame = { x: bendMiddle.x, z: bendMiddle.z, turn: -BEND, radius: bendMiddle.radius + PASSAGE_WIDTH / 2 };
const passage = createPassage({
    rooms: ROOMS, width: PASSAGE_WIDTH, floor: FLOOR, ceiling: PASSAGE_CEILING, floorLook: 'oak',
    parts: [
        { frame: BEND_FRAME, length: BEND * (bendMiddle.radius + PASSAGE_WIDTH / 2), light: { along: [0.6, BEND * (bendMiddle.radius + PASSAGE_WIDTH / 2) - 0.3], across: [0.92, 1] } },
        { frame: { x: ILLUSIONS_PASSAGE_END.x[1], z: bendMiddle.z, turn: SOUTH }, length: ILLUSIONS_PASSAGE_END.z - bendMiddle.z },
    ],
});
const PLANTS: readonly FloorSpot[] = [0.75, 2.45, 3.62].map((angle) => ({ ...toMuseum(LOWER_HALL_WALL, angle * RADIUS, 0.5, { x: 0, z: 0 }), floor: FLOOR }));
const words = writeInCurve({
    frame: LOWER_HALL_WALL, along: 0.48 * RADIUS, rooms: ROOMS, look: 'plaster', floor: FLOOR, width: 1.4,
    title: 'The Lower Hall',
    text: 'The round window at the top of the dome is also the floor of the atrium. It is made of three sheets of glass bonded together, laid on steel beams, and visitors upstairs are welcome to walk across it. On a clear day the sun makes a bright circle on the floor of this hall. The hanging spheres can be seen from below by standing in the middle and looking up.',
});

const DOMES: readonly CurvedCeiling[] = [{
    kind: 'dome', rooms: ['lower-hall', 'atrium'], look: 'plaster', ...MIDDLE, radius: RADIUS, holeRadius: DOME_HOLE, base: DOME_FOOT, rise: DOME_RISE,
}];

export const LOWER_HALL_PLAN: RoomPlan = {
    room: { id: 'lower-hall', visibleRooms: ['lower-hall', 'lower-stairs', 'atrium', 'entrance', 'illusions-corridor', 'pixels-corridor', 'sound-corridor', 'machines-corridor'] },
    blocks: [
        ...createWall({
            rooms: ROOMS, frame: LOWER_HALL_WALL, axis: 'x', along: [0, WALL_LENGTH], lowSide: -WALL_THICKNESS, y: [FLOOR - 0.3, DOME_FOOT + 0.05],
            openings: DOORWAYS.map(createDoorwayOpening), skirtings: [{ side: 'high', floor: FLOOR }],
        }),
        // It reaches under the ends of the passages, a hair lower than their floors, so that the two never flicker where they overlap
        createSlab('oak', ROOMS, [0, WALL_LENGTH], [-WALL_THICKNESS - 0.05, RADIUS], FLOOR - 0.001, LOWER_HALL_WALL),
        ...DOORWAYS.flatMap(createDoorwayBlocks),
        ...passage.blocks,
        ...createColonnade(),
        // Three benches round the middle, that face out, clear of the ways through
        ...[[1.15, 2], [3.6, 4.3], [6, 6.56]].flatMap(([from, to]) => createRoundBench(ROOMS, { ...MIDDLE, floor: FLOOR }, 3, [from, to])),
        words.panel,
        ...PLANTS.map((spot) => createPlantBlock(ROOMS, spot)),
    ],
    walkingSurfaces: [
        // Through each doorway, as far as the passage beyond it
        createFloor([0, WALL_LENGTH], [-WALL_THICKNESS - 0.05, RADIUS], FLOOR, LOWER_HALL_WALL),
        ...passage.walkingSurfaces,
        // Through the wall at the other end of the passage
        createFloor(ILLUSIONS_PASSAGE_END.x, [ILLUSIONS_PASSAGE_END.z, ILLUSIONS_PASSAGE_END.z + WALL_THICKNESS], FLOOR),
    ],
    doorways: DOORWAYS,
    // One under the glass, where the daylight comes from, and one over the landing at the foot of the stairs. They show from the
    // atrium, which has hardly any lights to spare
    lamps: [
        { ...MIDDLE, y: FLOOR + 3.7, intensity: 16, range: 13 },
        { x: 0, y: FLOOR + 3.4, z: -12.2, intensity: 7, range: 8 },
    ],
    ceilingPanels: [],
    plants: PLANTS,
    artworks: [],
    wallTexts: [words.wallText],
    curvedCeilings: DOMES,
};

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/**
 * Finds the circle that the middle of the curved passage follows. It starts
 * on the line straight out from the middle of the hall, and has turned to
 * due south by the time it's in line with the middle of the passage's end.
 */
function findBend(): { x: number; z: number; radius: number } {
    const endX = (ILLUSIONS_PASSAGE_END.x[0] + ILLUSIONS_PASSAGE_END.x[1]) / 2;
    const startX = MIDDLE.x + PASSAGE_START * Math.sin(BEND);
    const startZ = MIDDLE.z + PASSAGE_START * Math.cos(BEND);
    const radius = (endX - startX) / (1 - Math.cos(BEND));
    return { x: endX - radius, z: startZ + radius * Math.sin(BEND), radius };
}

/** Creates a ring of slim columns that hold up the dome, with every way out between two of them. */
function createColonnade(): Block[] {
    const count = 12;
    const out = 4.75;
    const top = DOME_FOOT + DOME_RISE * Math.sqrt(1 - (out / RADIUS) ** 2) + 0.05;
    return Array.from({ length: count }, (_, i) => {
        const angle = ((i + 0.5) * 2 * Math.PI) / count;
        return createColumn(ROOMS, { x: MIDDLE.x + out * Math.cos(angle), z: MIDDLE.z + out * Math.sin(angle), floor: FLOOR }, top, 0.12);
    });
}
