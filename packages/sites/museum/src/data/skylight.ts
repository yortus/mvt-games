import { type Block, type BlockLook, createBlock, type Extent } from './block';
import type { Frame } from './frame';
import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** A hole in a ceiling that the sun shines through, as seen from above. */
export interface Skylight {
    readonly x: Extent;
    readonly z: Extent;
}

export interface CeilingOptions {
    readonly rooms: readonly RoomId[];
    readonly x: Extent;
    readonly z: Extent;
    /** The height of its underside. It's `CEILING_THICKNESS` thick from there. */
    readonly ceiling: number;
    readonly skylights?: readonly Skylight[];
    /** What it's painted with. Defaults to white plaster. */
    readonly look?: BlockLook;
    /** The axes that it's planned on. The museum's own, when it's absent. */
    readonly frame?: Frame;
}

/** How thick a ceiling is. */
export const CEILING_THICKNESS = 0.2;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the blocks of a flat ceiling. Each skylight is a shaft through it,
 * with steel bars across the top. The glass isn't drawn, as in the atrium's
 * roof, so the sky shows between the bars.
 */
export function createCeiling({ rooms, x, z, ceiling, skylights = [], look = 'plaster', frame }: CeilingOptions): Block[] {
    const top = ceiling + CEILING_THICKNESS;
    const blocks: Block[] = [];
    // The ceiling is cut into strips along x at each skylight's edges, and each strip is solid but for the skylights in it
    const inside = skylights.flatMap((skylight) => skylight.x).filter((edge) => edge > x[0] && edge < x[1]);
    const edges = [...new Set([x[0], ...inside, x[1]])].sort((a, b) => a - b);
    for (let i = 1; i < edges.length; i++) {
        const strip: Extent = [edges[i - 1], edges[i]];
        const middle = (strip[0] + strip[1]) / 2;
        let north = z[0];
        for (const skylight of skylights.filter((each) => each.x[0] < middle && each.x[1] > middle).sort((a, b) => a.z[0] - b.z[0])) {
            addPlaster(strip, [north, skylight.z[0]], [ceiling, top]);
            north = skylight.z[1];
        }
        addPlaster(strip, [north, z[1]], [ceiling, top]);
    }
    for (const skylight of skylights) addShaft(skylight);
    return blocks;

    function addShaft({ x: across, z: along }: Skylight): void {
        const y: Extent = [top, top + SHAFT_HEIGHT];
        const wide: Extent = [across[0] - SHAFT_THICKNESS, across[1] + SHAFT_THICKNESS];
        addPlaster(wide, [along[0] - SHAFT_THICKNESS, along[0]], y);
        addPlaster(wide, [along[1], along[1] + SHAFT_THICKNESS], y);
        addPlaster([across[0] - SHAFT_THICKNESS, across[0]], along, y);
        addPlaster([across[1], across[1] + SHAFT_THICKNESS], along, y);
        const barY: Extent = [y[1] - 0.06, y[1]];
        const middleX = (across[0] + across[1]) / 2;
        const middleZ = (along[0] + along[1]) / 2;
        blocks.push(
            createBlock({ look: 'steel', rooms, frame, x: [middleX - 0.025, middleX + 0.025], y: barY, z: along, isPassable: true }),
            createBlock({ look: 'steel', rooms, frame, x: across, y: barY, z: [middleZ - 0.025, middleZ + 0.025], isPassable: true }),
        );
    }

    function addPlaster(across: Extent, along: Extent, y: Extent): void {
        if (along[1] > along[0]) blocks.push(createBlock({ look, rooms, frame, x: across, y, z: along, isPassable: true }));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** How far a skylight's sides rise above the ceiling, and how thick they are. */
const SHAFT_HEIGHT = 0.3;
const SHAFT_THICKNESS = 0.1;
