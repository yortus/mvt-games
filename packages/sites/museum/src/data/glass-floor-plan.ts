import { type Block, createBlock, type Extent } from './block';
import { LOWER_FLOOR, WALL_THICKNESS } from './constants';
import type { Frame } from './frame';
import type { RoomId } from './room-plan';

// The round glass floor in the middle of the atrium, under the hanging
// spheres. It's also the top of the Lower Hall's dome, so the sun shines
// through it onto the floor below.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

/** The middle of the glass, and how far out it reaches. The Lower Hall is round the same middle. */
export const GLASS_FLOOR = { x: 0, z: -2, radius: 2.3 } as const;
/** How far out the Lower Hall's wall is, and where the way in from the stairs meets it: a little way inside the wall, which is round. */
export const LOWER_HALL_RADIUS = 6.2;
export const LOWER_HALL_NORTH_Z = GLASS_FLOOR.z - LOWER_HALL_RADIUS - WALL_THICKNESS + 0.08;
/** Half the width of the square hole in the atrium's stone that the glass is in. A round stone border fills in its corners. */
export const GLASS_HOLE_HALF_WIDTH = 2.5;

/** Where the dome below ends, in a short round shaft up to the glass. */
export const SHAFT_FOOT = LOWER_FLOOR + 4.45;

const ROOMS: readonly RoomId[] = ['atrium', 'lower-hall'];
const GLASS_THICKNESS = 0.06;
const { x: MIDDLE_X, z: MIDDLE_Z, radius: RADIUS } = GLASS_FLOOR;
const CIRCLE: Frame = { x: MIDDLE_X, z: MIDDLE_Z, turn: 0, radius: RADIUS };
const ROUND: Extent = [0, 2 * Math.PI * RADIUS];
/** How far the border reaches, past the corners of the square hole. */
const BORDER = GLASS_HOLE_HALF_WIDTH * Math.SQRT2 + 0.05 - RADIUS;

export const GLASS_FLOOR_BLOCKS: readonly Block[] = [
    createBlock({ look: 'pane', rooms: ROOMS, frame: CIRCLE, x: ROUND, y: [-GLASS_THICKNESS, 0], z: [0, RADIUS], isPassable: true }),
    // The stone round it, a hair lower than the rest of the floor, so that the two never flicker where they overlap
    createBlock({ look: 'stone', rooms: ROOMS, frame: CIRCLE, x: ROUND, y: [-0.29, -0.001], z: [-BORDER, 0], isPassable: true }),
    createBlock({ look: 'steel', rooms: ROOMS, frame: CIRCLE, x: ROUND, y: [-0.05, 0.003], z: [-0.02, 0.05], isPassable: true }),
    // The inside of the shaft
    createBlock({ look: 'plaster', rooms: ROOMS, frame: CIRCLE, x: ROUND, y: [SHAFT_FOOT, -0.29], z: [-0.12, 0], isPassable: true }),
    ...createBeams(),
];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Creates the steel beams that the glass rests on: four each way, as long as the circle is wide where they cross it. */
function createBeams(): Block[] {
    const y: Extent = [-0.2, -GLASS_THICKNESS];
    return [-1.38, -0.46, 0.46, 1.38].flatMap((out) => {
        const half = Math.sqrt(RADIUS * RADIUS - out * out);
        return [
            createBlock({ look: 'steel', rooms: ROOMS, x: [MIDDLE_X - half, MIDDLE_X + half], y, z: [MIDDLE_Z + out - 0.02, MIDDLE_Z + out + 0.02], isPassable: true }),
            createBlock({ look: 'steel', rooms: ROOMS, x: [MIDDLE_X + out - 0.02, MIDDLE_X + out + 0.02], y, z: [MIDDLE_Z - half, MIDDLE_Z + half], isPassable: true }),
        ];
    });
}
