import { type Block, createBlock, type Extent } from './block';
import type { FloorSpot, RoomId, WalkingSurface } from './room-plan';

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/** Creates a level floor to walk on. */
export function createFloor(x: Extent, z: Extent, height: number): WalkingSurface {
    return { minX: x[0], maxX: x[1], minZ: z[0], maxZ: z[1], northHeight: height, southHeight: height };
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

/** Creates a row of cinema seats that face north, by the middle of the row. */
export function createSeats(rooms: readonly RoomId[], { x, z, floor }: FloorSpot, count: number): Block[] {
    const createPart = (look: 'velvet' | 'dark', across: Extent, y: Extent, along: Extent): Block => createBlock({
        look, rooms, x: [x + across[0], x + across[1]], y: [floor + y[0], floor + y[1]], z: [z + along[0], z + along[1]],
    });
    const west = (-count * SEAT_WIDTH) / 2;
    const blocks: Block[] = [];
    for (let i = 0; i < count; i++) {
        const seat: Extent = [west + i * SEAT_WIDTH + 0.045, west + (i + 1) * SEAT_WIDTH - 0.045];
        blocks.push(createPart('velvet', seat, [0.3, 0.45], [-0.3, 0.2]), createPart('velvet', seat, [0.3, 0.98], [0.2, 0.32]));
    }
    // An arm on each side of every seat, which stands on the floor
    for (let i = 0; i <= count; i++) {
        const arm = west + i * SEAT_WIDTH;
        blocks.push(createPart('dark', [arm - 0.035, arm + 0.035], [0, 0.62], [-0.22, 0.3]));
    }
    return blocks;
}

/** Creates a white plinth for a sculpture. */
export function createPlinth(rooms: readonly RoomId[], { x, z, floor }: FloorSpot): Block {
    return createBlock({
        look: 'plaster', rooms, x: [x - PLINTH_HALF_WIDTH, x + PLINTH_HALF_WIDTH], y: [floor, floor + PLINTH_HEIGHT], z: [z - PLINTH_HALF_WIDTH, z + PLINTH_HALF_WIDTH],
    });
}

/** Creates what keeps the visitor from walking through a plant, which has a view of its own. */
export function createPlantBlock(rooms: readonly RoomId[], { x, z, floor }: FloorSpot): Block {
    return createBlock({ look: 'hidden', rooms, x: [x - 0.22, x + 0.22], y: [floor, floor + 1.5], z: [z - 0.22, z + 0.22] });
}

/** How high a sculpture's plinth is. */
export const PLINTH_HEIGHT = 0.55;

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const PLINTH_HALF_WIDTH = 0.55;
/** From the middle of one arm to the next. */
const SEAT_WIDTH = 0.62;
