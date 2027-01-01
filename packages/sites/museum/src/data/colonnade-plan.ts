import { type Block, type BlockLook, createBlock, type Extent } from './block';
import { LOWER_FLOOR, WALL_THICKNESS } from './constants';
import type { Frame } from './frame';
import { PLINTH_HEIGHT } from './furniture';
import type { FloorSpot, Lamp, RoomId, WalkingSurface } from './room-plan';

// A colonnade that looks about three times as long as it is, off the hall on
// the lower floor. It's a long straight one that has been squeezed toward a
// point at eye level, far beyond its end. So the further in something is, the
// smaller it is, and the closer to eye level: the floor rises, the ceiling
// comes down, the walls draw in, and the columns stand closer together. From
// the way in, it can't be told from the long one. A rail keeps visitors to
// the part where they can still stand up.

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const ROOMS: readonly RoomId[] = ['illusions-corridor'];
const EYE_LEVEL = 1.6;
/** Its size at the way in. */
const HALF_WIDTH = 1.15;
const HEIGHT = 2.55;
/** How large things are at its far end, beside the same things at the way in. */
const LAST_SCALE = 0.4;
const LENGTH = 6.4;
/** How far in everything would have shrunk to nothing. */
const TO_POINT = LENGTH / (1 - LAST_SCALE);
/** Its columns stand in pairs, one pair each time that everything has shrunk by the same share. */
const PAIR_COUNT = 9;
const SHRINK = LAST_SCALE ** (1 / (PAIR_COUNT - 1));
/** How far in the rail is. */
const RAIL_IN = 2.7;

/** The middle of the way in, on the east wall of the hall. */
const WAY_IN_Z = 9.6;
const HALL_EAST_X = 10.1;
const START_X = HALL_EAST_X + WALL_THICKNESS;

/** The hole that it needs in the hall's wall. */
export const COLONNADE_OPENING = { along: [WAY_IN_Z - HALF_WIDTH, WAY_IN_Z + HALF_WIDTH], y: [LOWER_FLOOR - 0.3, LOWER_FLOOR + HEIGHT] } as const;

/** The small sculpture at its far end, on the floor there, and how large it is beside one on a plinth of the usual size. */
export const COLONNADE_SCULPTURE_SPOT: FloorSpot = { x: START_X + LENGTH - 0.42, z: WAY_IN_Z, floor: LOWER_FLOOR + findFloor(LENGTH - 0.42) };
export const COLONNADE_SCULPTURE_SCALE = 0.42;

export const COLONNADE_BLOCKS: readonly Block[] = [
    ...createShell(),
    ...createColumns(),
    // The rail, on two posts
    createBlock({ look: 'steel', rooms: ROOMS, x: [START_X + RAIL_IN, START_X + RAIL_IN + 0.05], y: [LOWER_FLOOR + findFloor(RAIL_IN) + 0.6, LOWER_FLOOR + findFloor(RAIL_IN) + 0.65], z: listSides(RAIL_IN) }),
    ...[-1, 1].map((side) => {
        const z = WAY_IN_Z + side * (HALF_WIDTH * findScale(RAIL_IN) - 0.35);
        return createBlock({ look: 'steel', rooms: ROOMS, x: [START_X + RAIL_IN, START_X + RAIL_IN + 0.05], y: [LOWER_FLOOR + findFloor(RAIL_IN) - 0.05, LOWER_FLOOR + findFloor(RAIL_IN) + 0.6], z: [z - 0.025, z + 0.025] });
    }),
    // The sculpture's own small plinth
    createBlock({
        look: 'plaster', rooms: ROOMS, x: [COLONNADE_SCULPTURE_SPOT.x - 0.2, COLONNADE_SCULPTURE_SPOT.x + 0.2], z: [WAY_IN_Z - 0.2, WAY_IN_Z + 0.2],
        y: [COLONNADE_SCULPTURE_SPOT.floor - 0.1, COLONNADE_SCULPTURE_SPOT.floor + PLINTH_HEIGHT * COLONNADE_SCULPTURE_SCALE],
    }),
];

export const COLONNADE_SURFACES: readonly WalkingSurface[] = [
    { minX: HALL_EAST_X - 0.05, maxX: START_X, minZ: WAY_IN_Z - HALF_WIDTH, maxZ: WAY_IN_Z + HALF_WIDTH, height: LOWER_FLOOR },
    { minX: START_X, maxX: START_X + RAIL_IN, minZ: WAY_IN_Z - HALF_WIDTH, maxZ: WAY_IN_Z + HALF_WIDTH, height: LOWER_FLOOR, eastRise: findFloor(RAIL_IN) },
];

export const COLONNADE_LAMPS: readonly Lamp[] = [{ x: START_X + 3.6, y: LOWER_FLOOR + 1.75, z: WAY_IN_Z, intensity: 3, range: 5 }];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns how large things are `along` metres in, beside the same things at the way in. */
function findScale(along: number): number {
    return 1 - along / TO_POINT;
}

/** Returns how high its floor is, above the hall's. */
function findFloor(along: number): number {
    return EYE_LEVEL * (1 - findScale(along));
}

/** Returns where its two walls are. */
function listSides(along: number): Extent {
    const half = HALF_WIDTH * findScale(along);
    return [WAY_IN_Z - half, WAY_IN_Z + half];
}

/** Returns how far in each pair of columns is, from the way in to the far end. */
function listPairs(): number[] {
    return Array.from({ length: PAIR_COUNT }, (_, i) => TO_POINT * (1 - SHRINK ** i));
}

/** Creates the floor, which is in dark and pale bands, the ceiling, the walls, and the end. */
function createShell(): Block[] {
    const pairs = listPairs();
    // The floor starts in the hole in the hall's wall
    const blocks: Block[] = [createBlock({ look: 'stone', rooms: ROOMS, x: [HALL_EAST_X, START_X], y: [LOWER_FLOOR - 0.1, LOWER_FLOOR], z: listSides(0), isPassable: true })];
    for (let i = 0; i < pairs.length - 1; i++) {
        const middle = (pairs[i] + pairs[i + 1]) / 2;
        addBand('slate', pairs[i], middle);
        addBand('stone', middle, pairs[i + 1]);
    }
    const lean = Math.atan(HALF_WIDTH / TO_POINT);
    const wallLength = LENGTH / Math.cos(lean) + 0.1;
    const northWall: Frame = { x: START_X, z: WAY_IN_Z - HALF_WIDTH, turn: lean };
    const southWall: Frame = { x: START_X, z: WAY_IN_Z + HALF_WIDTH, turn: -lean };
    const y: Extent = [LOWER_FLOOR - 0.3, LOWER_FLOOR + HEIGHT];
    const [endNorth, endSouth] = listSides(LENGTH);
    blocks.push(
        createBlock({ look: 'plaster', rooms: ROOMS, frame: northWall, x: [0, wallLength], y, z: [-WALL_THICKNESS, 0] }),
        createBlock({ look: 'plaster', rooms: ROOMS, frame: southWall, x: [0, wallLength], y, z: [0, WALL_THICKNESS] }),
        createBlock({ look: 'plaster', rooms: ROOMS, x: [START_X + LENGTH, START_X + LENGTH + 0.2], y, z: [endNorth - 0.3, endSouth + 0.3] }),
        createBlock({
            look: 'plaster', rooms: ROOMS, x: [START_X, START_X + LENGTH + 0.2], y: [LOWER_FLOOR + HEIGHT, LOWER_FLOOR + HEIGHT + 0.2], z: [WAY_IN_Z - HALF_WIDTH - 0.3, WAY_IN_Z + HALF_WIDTH + 0.3],
            eastRise: -(HEIGHT - EYE_LEVEL) * (1 - findScale(LENGTH + 0.2)), isPassable: true,
        }),
    );
    return blocks;

    function addBand(look: BlockLook, from: number, to: number): void {
        const [north, south] = listSides(from);
        blocks.push(createBlock({
            look, rooms: ROOMS, x: [START_X + from, START_X + to], y: [LOWER_FLOOR + findFloor(from) - 0.1, LOWER_FLOOR + findFloor(from)], z: [north, south],
            eastRise: findFloor(to) - findFloor(from), isPassable: true,
        }));
    }
}

/** Creates the pairs of round columns, each with a square foot and a square top, all as large as they should look. */
function createColumns(): Block[] {
    return listPairs().flatMap((along) => {
        const scale = findScale(along);
        const foot = LOWER_FLOOR + findFloor(along);
        const top = foot + HEIGHT * scale;
        const radius = 0.12 * scale;
        const half = 0.15 * scale;
        const slab = 0.09 * scale;
        return listSides(along).flatMap((wall, i) => {
            const x = START_X + along + half;
            const z = wall + (i === 0 ? half : -half);
            const square = { x: [x - half, x + half], z: [z - half, z + half] } as const;
            return [
                createBlock({ look: 'trim', rooms: ROOMS, ...square, y: [foot - 0.05, foot + slab] }),
                createBlock({ look: 'trim', rooms: ROOMS, ...square, y: [top - slab, top], isPassable: true }),
                createBlock({ look: 'plaster', rooms: ROOMS, frame: { x, z, turn: 0, radius }, x: [0, 2 * Math.PI * radius], y: [foot, top - slab], z: [0, radius] }),
            ];
        });
    });
}
