import { type Block, type BlockLook, createBlock, type Extent } from './block';
import { WALL_THICKNESS } from './constants';
import type { Frame } from './frame';
import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

/** A hole in a wall, such as a window or a doorway. */
export interface WallOpening {
    /** How far it reaches along the wall. */
    readonly along: Extent;
    readonly y: Extent;
}

/** A skirting board, along the foot of one side of a wall. */
export interface Skirting {
    /** The side it's on. The low side faces north or west, and the high side faces south or east. */
    readonly side: 'low' | 'high';
    readonly floor: number;
    /** How far it reaches along the wall. The whole wall when it's absent. */
    readonly along?: Extent;
}

export interface WallOptions {
    readonly rooms: readonly RoomId[];
    /** The axis that the wall runs along. */
    readonly axis: 'x' | 'z';
    readonly along: Extent;
    /** Where its low side is, on the other axis. */
    readonly lowSide: number;
    /** How thick it is. Defaults to `WALL_THICKNESS`. */
    readonly thickness?: number;
    readonly y: Extent;
    readonly openings?: readonly WallOpening[];
    readonly skirtings?: readonly Skirting[];
    /** What it's painted with. Defaults to white plaster. */
    readonly look?: BlockLook;
    /** The axes that it's planned on, for a wall at an angle, or one that bends round a circle. The museum's own, when it's absent. */
    readonly frame?: Frame;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Creates the blocks of a wall, with its openings left out of it.
 * The wall is cut into upright strips at every opening's edges. A strip is
 * solid but for the openings that cross it.
 */
export function createWall({ rooms, axis, along, lowSide, y, openings = [], skirtings = [], look = 'plaster', thickness = WALL_THICKNESS, frame }: WallOptions): Block[] {
    const highSide = lowSide + thickness;
    const blocks: Block[] = [];
    for (const strip of cutIntoStrips(along, openings)) {
        let bottom = y[0];
        for (const opening of findOpeningsAcross(strip, openings)) {
            if (opening.y[0] > bottom) addBlock(look, strip, [bottom, opening.y[0]], [lowSide, highSide]);
            bottom = opening.y[1];
        }
        if (bottom < y[1]) addBlock(look, strip, [bottom, y[1]], [lowSide, highSide]);
    }
    for (const { side, floor, along: reach = along } of skirtings) {
        const across: Extent = side === 'low' ? [lowSide - SKIRTING_DEPTH, lowSide] : [highSide, highSide + SKIRTING_DEPTH];
        const doorways = openings.filter((opening) => opening.y[0] <= floor && opening.y[1] > floor);
        for (const strip of cutIntoStrips(reach, doorways)) {
            if (findOpeningsAcross(strip, doorways).length === 0) addBlock('skirting', strip, [floor, floor + SKIRTING_HEIGHT], across);
        }
    }
    return blocks;

    function addBlock(blockLook: BlockLook, strip: Extent, height: Extent, across: Extent): void {
        blocks.push(createBlock({
            look: blockLook, rooms, frame, x: axis === 'x' ? strip : across, y: height, z: axis === 'x' ? across : strip, isPassable: blockLook === 'skirting',
        }));
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const SKIRTING_HEIGHT = 0.12;
const SKIRTING_DEPTH = 0.015;

/** Cuts a length of wall at each opening's edges. */
function cutIntoStrips(along: Extent, openings: readonly WallOpening[]): Extent[] {
    const inside = openings.flatMap((opening) => opening.along).filter((edge) => edge > along[0] && edge < along[1]);
    const edges = [...new Set([along[0], ...inside, along[1]])].sort((a, b) => a - b);
    return edges.slice(1).map((edge, i) => [edges[i], edge]);
}

/** Returns the openings that cross a strip, from the lowest up. */
function findOpeningsAcross(strip: Extent, openings: readonly WallOpening[]): WallOpening[] {
    const middle = (strip[0] + strip[1]) / 2;
    return openings.filter((opening) => opening.along[0] < middle && opening.along[1] > middle).sort((a, b) => a.y[0] - b.y[0]);
}
