import { BALCONY_WIDTH, END_LENGTH, NORTH_END } from './atrium-frames';
import { type Block, createBlock, type Extent } from './block';
import { FIRST_FLOOR } from './constants';
import { createFloor } from './furniture';
import type { RoomId, WalkingSurface } from './room-plan';

// The grand staircase. Two curved flights climb round the north end of the
// atrium, one on each side, from the doorway in the middle of it up to the
// ends of the balcony. Each is solid at its foot, and open underneath from
// where a visitor can walk below it. Here, x runs along the wall, from the
// top of the west flight to the top of the east one.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** Where the west flight has its foot, and the east one. The doorway is between them. */
export const WEST_FOOT = END_LENGTH / 2 - 2.51;
const EAST_FOOT = END_LENGTH / 2 + 2.51;
/** How high a flight is where it stops being solid. */
const SOLID_HEIGHT = 2.35;
/** How far along the wall that is from each end of the stairs. */
export const OPEN_LENGTH = WEST_FOOT * (1 - SOLID_HEIGHT / FIRST_FLOOR);
/** How high a balustrade's glass is. */
export const PANEL_HEIGHT = 1.02;
/** What's lower than this keeps out a visitor who walks underneath. */
const HEAD_ROOM = 1.8;
const ROOMS: readonly RoomId[] = ['atrium'];
const ACROSS: Extent = [0, BALCONY_WIDTH];

export const STAIRCASE_BLOCKS: readonly Block[] = [...createSteps(), ...createBalustrades()];

export const STAIRCASE_SURFACES: readonly WalkingSurface[] = [
    { ...createFloor([0, WEST_FOOT], ACROSS, FIRST_FLOOR, NORTH_END), eastRise: -FIRST_FLOOR },
    { ...createFloor([EAST_FOOT, END_LENGTH], ACROSS, 0, NORTH_END), eastRise: FIRST_FLOOR },
];

/** Where the ground floor carries on by the wall: between the two flights, and under the open part of the east one. The stairs to the lower floor are under the west one. */
export const GROUND_BY_THE_STAIRS: readonly Extent[] = [[WEST_FOOT, EAST_FOOT], [END_LENGTH - OPEN_LENGTH, END_LENGTH]];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createSteps(): Block[] {
    const blocks: Block[] = [];
    const stepsInFlight = 32;
    const run = WEST_FOOT / stepsInFlight;
    const rise = FIRST_FLOOR / stepsInFlight;
    for (let i = 0; i < stepsInFlight; i++) {
        const top = (i + 1) * rise;
        const bottom = top < SOLID_HEIGHT ? 0 : top - 0.32;
        const west = WEST_FOOT - (i + 1) * run;
        const east = EAST_FOOT + i * run;
        for (const from of [west, east]) {
            blocks.push(
                createBlock({ look: 'stone', rooms: ROOMS, frame: NORTH_END, x: [from, from + run], y: [top - 0.05, top], z: ACROSS, isPassable: true }),
                createBlock({ look: 'plaster', rooms: ROOMS, frame: NORTH_END, x: [from, from + run], y: [bottom, top - 0.05], z: ACROSS, isPassable: true }),
            );
        }
    }
    // The back of the solid part, which keeps the visitor from walking into it from under the open part
    for (const x of [OPEN_LENGTH, END_LENGTH - OPEN_LENGTH - 0.2]) {
        blocks.push(createBlock({ look: 'hidden', rooms: ROOMS, frame: NORTH_END, x: [x, x + 0.2], y: [0, SOLID_HEIGHT - 0.35], z: ACROSS }));
    }
    return blocks;
}

/** Creates curved glass panels with a steel handrail, along the open side of each flight. Hidden blocks keep the visitor back all the way along it. */
function createBalustrades(): Block[] {
    const blocks: Block[] = [];
    const edge: Extent = [BALCONY_WIDTH - 0.04, BALCONY_WIDTH - 0.01];
    const railEdge: Extent = [BALCONY_WIDTH - 0.055, BALCONY_WIDTH + 0.005];
    const pieces = 12;
    const length = WEST_FOOT / pieces;
    for (const [x, low, eastRise] of [[[0, WEST_FOOT], FIRST_FLOOR, -FIRST_FLOOR], [[EAST_FOOT, END_LENGTH], 0, FIRST_FLOOR]] as const) {
        blocks.push(
            createBlock({ look: 'glass', rooms: ROOMS, frame: NORTH_END, x, y: [low + 0.02, low + PANEL_HEIGHT], z: edge, eastRise, isPassable: true }),
            createBlock({ look: 'steel', rooms: ROOMS, frame: NORTH_END, x, y: [low + PANEL_HEIGHT, low + PANEL_HEIGHT + 0.05], z: railEdge, eastRise, isPassable: true }),
        );
    }
    for (let i = 0; i < pieces; i++) {
        // From the foot of a flight to its top
        const bottom = (i / pieces) * FIRST_FLOOR;
        const top = ((i + 1) / pieces) * FIRST_FLOOR;
        const y: Extent = [top < SOLID_HEIGHT ? 0 : Math.max(HEAD_ROOM, bottom - 0.32), top + PANEL_HEIGHT];
        for (const from of [WEST_FOOT - (i + 1) * length, EAST_FOOT + i * length]) {
            blocks.push(createBlock({ look: 'hidden', rooms: ROOMS, frame: NORTH_END, x: [from, from + length], y, z: edge }));
        }
    }
    return blocks;
}
