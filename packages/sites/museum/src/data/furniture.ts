import { type Block, createBlock, type Extent, type FloorLook } from './block';
import type { Frame } from './frame';
import type { FloorSpot, RoomId, WalkingSurface } from './room-plan';

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/** Creates a level floor to walk on. */
export function createFloor(x: Extent, z: Extent, height: number, frame?: Frame): WalkingSurface {
    return { minX: x[0], maxX: x[1], minZ: z[0], maxZ: z[1], height, frame };
}

/** Creates a slab of floor, by the height of its top. */
export function createSlab(look: FloorLook, rooms: readonly RoomId[], x: Extent, z: Extent, floor: number, frame?: Frame): Block {
    return createBlock({ look, rooms, frame, x, y: [floor - SLAB_THICKNESS, floor], z, isPassable: true });
}

/** Creates a round bench, which people sit on facing out from its middle, or a part of one, by where it starts and ends in radians. */
export function createRoundBench(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, radius: number, [from, to]: Extent = [0, 2 * Math.PI]): Block[] {
    const frame: Frame = { x, z, turn: from, radius };
    const length = (to - from) * radius;
    return [
        createBlock({ look: 'timber', rooms, frame, x: [0, length], y: [floor + 0.38, floor + 0.46], z: [0, 0.5] }),
        createBlock({ look: 'dark', rooms, frame, x: [0.02, length - 0.02], y: [floor, floor + 0.38], z: [0.12, 0.38] }),
    ];
}

/** Creates a slim round column. */
export function createColumn(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, top: number, radius: number): Block {
    return createBlock({ look: 'plaster', rooms, frame: { x, z, turn: 0, radius }, x: [0, 2 * Math.PI * radius], y: [floor, top], z: [0, radius] });
}

/** Creates a bench with an oak seat on two steel legs, `axis` being the way it runs. */
export function createBench(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, axis: 'x' | 'z'): Block[] {
    const createPart = (look: 'timber' | 'steel', along: Extent, y: Extent, halfWidth: number): Block => {
        const across: Extent = [-halfWidth, halfWidth];
        const [reachX, reachZ] = axis === 'x' ? [along, across] : [across, along];
        return createBlock({
            look, rooms, x: [x + reachX[0], x + reachX[1]], y: [floor + y[0], floor + y[1]], z: [z + reachZ[0], z + reachZ[1]],
        });
    };
    return [
        createPart('timber', [-1, 1], [0.38, 0.46], 0.27),
        createPart('steel', [-0.82, -0.77], [0, 0.38], 0.24),
        createPart('steel', [0.77, 0.82], [0, 0.38], 0.24),
    ];
}

/** Creates one cinema seat, which stands at `spot` and faces `facing`. */
export function createSeat(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, facing: number): Block[] {
    // The frame's x axis runs from the left arm to the right one, and its z axis back from the screen
    const frame: Frame = { x, z, turn: facing + Math.PI / 2 };
    const createPart = (look: 'velvet' | 'dark', across: Extent, y: Extent, back: Extent): Block => createBlock({
        look, rooms, frame, x: across, y: [floor + y[0], floor + y[1]], z: back,
    });
    const half = SEAT_WIDTH / 2;
    return [
        createPart('velvet', [0.045 - half, half - 0.045], [0.3, 0.45], [-0.3, 0.2]),
        createPart('velvet', [0.045 - half, half - 0.045], [0.3, 0.98], [0.2, 0.32]),
        createPart('dark', [-half - 0.03, 0.03 - half], [0, 0.62], [-0.22, 0.3]),
        createPart('dark', [half - 0.03, half + 0.03], [0, 0.62], [-0.22, 0.3]),
    ];
}

/** Creates a white plinth for a sculpture. */
export function createPlinth(rooms: readonly RoomId[], { x, z, floor }: FloorSpot): Block {
    return createBlock({
        look: 'plaster', rooms, x: [x - PLINTH_HALF_WIDTH, x + PLINTH_HALF_WIDTH], y: [floor, floor + PLINTH_HEIGHT], z: [z - PLINTH_HALF_WIDTH, z + PLINTH_HALF_WIDTH],
    });
}

/** Creates a low round stand, for a sculpture that needs room round it. */
export function createRoundStand(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, radius: number, height: number): Block {
    return createBlock({ look: 'plaster', rooms, frame: { x, z, turn: 0, radius }, x: [0, 2 * Math.PI * radius], y: [floor, floor + height], z: [0, radius] });
}

/** Creates what keeps the visitor from walking through a plant, which has a view of its own. */
export function createPlantBlock(rooms: readonly RoomId[], { x, z, floor }: FloorSpot): Block {
    return createBlock({ look: 'hidden', rooms, x: [x - 0.22, x + 0.22], y: [floor, floor + 1.5], z: [z - 0.22, z + 0.22] });
}

/** How wide a cinema seat is, from the middle of one arm to the next. */
export const SEAT_WIDTH = 0.62;

/** How high a sculpture's plinth is, and half how wide. */
export const PLINTH_HEIGHT = 0.55;
export const PLINTH_HALF_WIDTH = 0.55;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SLAB_THICKNESS = 0.3;
