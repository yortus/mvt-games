import { type Block, createBlock, type Extent } from './block';
import { FIRST_FLOOR } from './constants';
import { createFloor } from './furniture';
import type { RoomId, WalkingSurface } from './room-plan';

// The grand staircase. One wide flight climbs north to a landing under a tall
// window, where it splits into two flights that climb back south to the
// balcony.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** How high the landing is. It's half way between the floors. */
export const LANDING = FIRST_FLOOR / 2;
/** Where each flight starts and ends, along z. */
export const STAIRS_NORTH_Z = -6.1;
export const STAIRS_SOUTH_Z = -1;
/** Half the first flight's width, and the sides of each of the two flights back. */
export const FIRST_FLIGHT_HALF_WIDTH = 2;
export const SIDE_FLIGHT_MIN_X = 2.4;
export const SIDE_FLIGHT_MAX_X = 5;
/** Where the platforms that the flights back arrive at end, along z, and the balcony's edge across the south end. */
export const PLATFORM_SOUTH_Z = 2;
export const BALCONY_SOUTH_EDGE_Z = 7;
/** The atrium's north wall, which the landing meets. */
export const LANDING_NORTH_Z = -10;

/** The two flights back from the landing, by their sides along x. */
const SIDE_FLIGHTS: readonly Extent[] = [[-SIDE_FLIGHT_MAX_X, -SIDE_FLIGHT_MIN_X], [SIDE_FLIGHT_MIN_X, SIDE_FLIGHT_MAX_X]];
const POSTS: readonly Extent[] = [[-SIDE_FLIGHT_MIN_X, -FIRST_FLIGHT_HALF_WIDTH], [FIRST_FLIGHT_HALF_WIDTH, SIDE_FLIGHT_MIN_X]];

export const STAIRCASE_BLOCKS: readonly Block[] = [...createSteps(), ...createBalustrades()];

export const STAIRCASE_SURFACES: readonly WalkingSurface[] = [
    createFlight([-FIRST_FLIGHT_HALF_WIDTH, FIRST_FLIGHT_HALF_WIDTH], LANDING, 0),
    createFloor([-SIDE_FLIGHT_MAX_X, SIDE_FLIGHT_MAX_X], [LANDING_NORTH_Z, STAIRS_NORTH_Z], LANDING),
    createFlight([-SIDE_FLIGHT_MAX_X, -SIDE_FLIGHT_MIN_X], LANDING, FIRST_FLOOR),
    createFlight([SIDE_FLIGHT_MIN_X, SIDE_FLIGHT_MAX_X], LANDING, FIRST_FLOOR),
];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createFlight(x: Extent, northHeight: number, southHeight: number): WalkingSurface {
    return { minX: x[0], maxX: x[1], minZ: STAIRS_NORTH_Z, maxZ: STAIRS_SOUTH_Z, northHeight, southHeight };
}

function createSteps(): Block[] {
    const rooms: readonly RoomId[] = ['atrium'];
    const blocks: Block[] = [];
    const stepsInFlight = 16;
    const run = (STAIRS_SOUTH_Z - STAIRS_NORTH_Z) / stepsInFlight;
    const rise = LANDING / stepsInFlight;
    for (let i = 0; i < stepsInFlight; i++) {
        // The first flight climbs north, and is solid down to the floor
        const south = STAIRS_SOUTH_Z - i * run;
        blocks.push(createBlock({
            look: 'stone', rooms, x: [-FIRST_FLIGHT_HALF_WIDTH, FIRST_FLIGHT_HALF_WIDTH], y: [0, (i + 1) * rise], z: [south - run, south], isPassable: true,
        }));
        // The two flights back climb south, and are open underneath
        const north = STAIRS_NORTH_Z + i * run;
        const top = LANDING + (i + 1) * rise;
        for (const x of SIDE_FLIGHTS) blocks.push(createBlock({ look: 'stone', rooms, x, y: [top - 0.3, top], z: [north, north + run], isPassable: true }));
    }
    // The first flight's back, beneath the landing, which keeps the visitor from walking into it from behind
    blocks.push(createBlock({
        look: 'hidden', rooms, x: [-FIRST_FLIGHT_HALF_WIDTH, FIRST_FLIGHT_HALF_WIDTH], y: [0, LANDING - 0.25], z: [STAIRS_NORTH_Z, STAIRS_NORTH_Z + 0.15],
    }));
    // A post on each side, where the flights meet the landing
    for (const x of POSTS) blocks.push(createBlock({ look: 'plaster', rooms, x, y: [0, LANDING + 1.1], z: [STAIRS_NORTH_Z - 0.1, STAIRS_NORTH_Z + 0.1] }));
    return blocks;
}

/** Creates glass panels with a steel handrail, along the edge of every drop. */
function createBalustrades(): Block[] {
    const rooms: readonly RoomId[] = ['atrium'];
    const blocks: Block[] = [];
    const panelHeight = 1.02;
    const railHeight = 0.05;
    const flightZ: Extent = [STAIRS_NORTH_Z, STAIRS_SOUTH_Z];

    for (const side of [-1, 1]) {
        const inner = side * (SIDE_FLIGHT_MIN_X - 0.04);
        const outer = side * (SIDE_FLIGHT_MAX_X + 0.04);
        addClimbing(side * (FIRST_FLIGHT_HALF_WIDTH + 0.04), LANDING, 0, 0);
        addClimbing(inner, LANDING, FIRST_FLOOR, LANDING);
        addClimbing(outer, LANDING, FIRST_FLOOR, LANDING);
        // The landing's ends, and the balcony's edge above them
        addLevel(widen(outer), [LANDING_NORTH_Z, STAIRS_NORTH_Z], LANDING);
        addLevel(widen(outer), [LANDING_NORTH_Z, STAIRS_NORTH_Z], FIRST_FLOOR);
        // Round the platform where the flight arrives, and on along the balcony
        addLevel(widen(inner), [STAIRS_SOUTH_Z, PLATFORM_SOUTH_Z + 0.05], FIRST_FLOOR);
        addLevel([Math.min(inner, outer), Math.max(inner, outer)], [PLATFORM_SOUTH_Z + 0.02, PLATFORM_SOUTH_Z + 0.05], FIRST_FLOOR);
        addLevel(widen(outer), [PLATFORM_SOUTH_Z + 0.05, BALCONY_SOUTH_EDGE_Z - 0.05], FIRST_FLOOR);
    }
    addLevel([-SIDE_FLIGHT_MAX_X - 0.04, SIDE_FLIGHT_MAX_X + 0.04], [BALCONY_SOUTH_EDGE_Z - 0.06, BALCONY_SOUTH_EDGE_Z - 0.03], FIRST_FLOOR);
    return blocks;

    /** Adds a level panel along an edge. It reaches down past the floor's edge, and keeps the visitor back from the drop. */
    function addLevel(x: Extent, z: Extent, floor: number): void {
        const top = floor + panelHeight;
        blocks.push(
            createBlock({ look: 'glass', rooms, x, y: [floor - 0.1, top], z }),
            createBlock({
                look: 'steel', rooms, x: [x[0] - 0.015, x[1] + 0.015], y: [top, top + railHeight], z: [z[0] - 0.015, z[1] + 0.015], isPassable: true,
            }),
        );
    }

    /** Adds a panel that climbs with a flight, `northHeight` high at the landing's end. A hidden block keeps the visitor back all the way along it. */
    function addClimbing(x: number, northHeight: number, southHeight: number, bottom: number): void {
        const southRise = southHeight - northHeight;
        const top = northHeight + panelHeight;
        blocks.push(
            createBlock({ look: 'glass', rooms, x: widen(x), y: [northHeight, top], z: flightZ, southRise, isPassable: true }),
            createBlock({ look: 'steel', rooms, x: [x - 0.03, x + 0.03], y: [top, top + railHeight], z: flightZ, southRise, isPassable: true }),
            createBlock({ look: 'hidden', rooms, x: [x - 0.04, x + 0.04], y: [bottom, Math.max(northHeight, southHeight) + panelHeight], z: flightZ }),
        );
    }

    /** Returns how far a pane of glass reaches, from its middle. */
    function widen(middle: number): Extent {
        return [middle - 0.015, middle + 0.015];
    }
}
