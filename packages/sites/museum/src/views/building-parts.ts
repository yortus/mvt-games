import type { Geometry3D } from '@pixi/3d';
import { type Block, type BlockLook, BLOCKS, CURVED_CEILINGS, listBoxes, RIBS, type RoomId } from '../data';
import { createBlocksGeometry, type Surroundings } from './blocks-geometry';
import { createCurvedCeilingsGeometry } from './curved-ceiling-geometry';
import { createMeshParts } from './mesh-parts';
import { createBoxFinder, type ReadShade } from './openness';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What looks alike and shows in the same rooms, as one geometry. */
export interface BuildingPart {
    readonly look: Exclude<BlockLook, 'hidden'>;
    readonly rooms: readonly RoomId[];
    readonly geometry: Geometry3D;
    /** Whether its corners have a soft shade, in the geometry's colours. */
    readonly isShaded: boolean;
}

// ---------------------------------------------------------------------------
// Factories
// ---------------------------------------------------------------------------

/**
 * Creates the building's parts. The soft shade in its corners takes far
 * longer to work out than everything else about them, and it's always the
 * same. So the museum's build works it out (`measureBuildingShades`), and
 * the page passes it here as `shades`. Without it, as on the dev server and
 * in the tests, the shade is worked out here.
 */
export function createBuildingParts(shades?: Uint8Array): BuildingPart[] {
    let nextShade = 0;
    const readShade: ReadShade | undefined = shades && (() => shades[nextShade++] / FULL_SHADE);
    const blocks = BLOCKS.filter((block) => !LOOKS_THAT_LET_LIGHT_PAST.includes(block.look));
    const surroundings: Surroundings = { blocks, listBoxesNear: createBoxFinder(blocks.flatMap(listBoxes)), readShade };
    const parts: BuildingPart[] = [];
    for (const group of groupByLook(BLOCKS)) {
        const { look, rooms } = group[0];
        if (look === 'hidden') continue;
        const isShaded = !UNSHADED_LOOKS.includes(look);
        parts.push({ look, rooms, geometry: createBlocksGeometry(group, isShaded ? surroundings : undefined), isShaded });
    }
    for (const group of groupByLook(CURVED_CEILINGS)) {
        const { look, rooms } = group[0];
        if (look !== 'hidden') parts.push({ look, rooms, geometry: createCurvedCeilingsGeometry(group, surroundings), isShaded: true });
    }
    for (const group of groupByLook(RIBS.map((rib) => ({ ...rib, look: 'steel' as const })))) {
        const bars = createMeshParts();
        for (const { points, radius } of group) {
            for (let i = 1; i < points.length; i++) bars.addTube(points[i - 1], points[i], radius, [1, 1, 1]);
        }
        parts.push({ look: 'steel', rooms: group[0].rooms, geometry: bars.createGeometry(), isShaded: false });
    }
    if (shades !== undefined && nextShade !== shades.length) throw new Error(`museum: the building needs ${nextShade} shades, and was passed ${shades.length}`);
    return parts;
}

/** Works out the building's soft shade, as one byte for each of its points, in the order that `createBuildingParts` reads them. */
export function measureBuildingShades(): Uint8Array {
    const shades: number[] = [];
    for (const { isShaded, geometry } of createBuildingParts()) {
        if (!isShaded) continue;
        const colors = geometry.getBuffer('aColor').data;
        // The shade is a grey, so its red is all of it
        for (let i = 0; i < colors.length; i += 4) shades.push(Math.round(colors[i] * FULL_SHADE));
    }
    return new Uint8Array(shades);
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The byte for a shade of 1, where nothing keeps the light off. */
const FULL_SHADE = 255;
/** What is too thin or too clear for a soft shade to show on it. Its material doesn't read vertex colours. */
const UNSHADED_LOOKS: readonly BlockLook[] = ['steel', 'glass', 'pane', 'pool', 'glow', 'neon'];
/** What keeps hardly any light off the walls beside it: what's clear, and what's thin or stands only a little way out. */
const LOOKS_THAT_LET_LIGHT_PAST: readonly BlockLook[] = ['glass', 'pane', 'pool', 'glow', 'neon', 'hidden', 'steel', 'trim', 'skirting'];

function groupByLook<T extends Pick<Block, 'look' | 'rooms'>>(things: readonly T[]): T[][] {
    const groups = new Map<string, T[]>();
    for (const thing of things) {
        const key = `${thing.look} ${thing.rooms.join(' ')}`;
        const group = groups.get(key);
        if (group === undefined) groups.set(key, [thing]);
        else group.push(thing);
    }
    return [...groups.values()];
}
