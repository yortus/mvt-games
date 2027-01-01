import { type Block, type BlockLook, createBlock, type Extent, type FloorLook } from './block';
import { WALL_THICKNESS } from './constants';
import { createFloor, createSlab } from './furniture';
import type { RoomId, WalkingSurface } from './room-plan';
import { createWall, type WallOpening } from './wall';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** What a stepped room is built from, for its plan. */
export interface SteppedRoom {
    readonly blocks: readonly Block[];
    readonly walkingSurfaces: readonly WalkingSurface[];
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface SteppedRoomOptions {
    /**
     * The room as seen from above, a square at a time, with north at the top.
     * A digit is a square of the room, and says which of `ceilings` is over
     * it. A dot is outside the room.
     */
    readonly squares: readonly string[];
    /** The north west corner of the squares, and how wide each one is. */
    readonly x: number;
    readonly z: number;
    readonly size: number;
    readonly floor: number;
    /** The height of each part of the ceiling, from the lowest up. The first is the one that the walls reach up to. */
    readonly ceilings: readonly number[];
    /** The top of the ceiling's blocks, over the highest part of it. */
    readonly top: number;
    /** The rooms that the floor and the ceiling show from, and the walls, which could be another room's too. */
    readonly rooms: readonly RoomId[];
    readonly wallRooms: readonly RoomId[];
    readonly floorLook: FloorLook;
    readonly wallLook: BlockLook;
    readonly ceilingLook: BlockLook;
    /** What a thin line along the foot of each step in the ceiling is made of. Without it, there's no line. */
    readonly stepLook?: BlockLook;
    /** The doorways in the walls that run from north to south, by where they are along z, and which wall by its room's side, along x. */
    readonly openings?: readonly (WallOpening & { readonly x: number })[];
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Creates a room whose walls go in steps, like the edge of a shape drawn in pixels, under a ceiling that goes up in steps too. */
export function createSteppedRoom({
    squares, x, z, size, floor, ceilings, top, rooms, wallRooms, floorLook, wallLook, ceilingLook, stepLook, openings = [],
}: SteppedRoomOptions): SteppedRoom {
    const rowCount = squares.length;
    const columnCount = squares[0].length;
    const y: Extent = [floor - 0.3, ceilings[0] + 0.05];
    const isInside = (row: number, column: number): boolean => (squares[row]?.[column] ?? '.') !== '.';
    const blocks: Block[] = [];
    const walkingSurfaces: WalkingSurface[] = [];

    // The floor and the ceiling, in strips of squares that are alike
    for (let row = 0; row < rowCount; row++) {
        const deep: Extent = [z + row * size, z + (row + 1) * size];
        for (const [from, to] of findRuns(columnCount, (column) => (isInside(row, column) ? 'inside' : ''))) {
            const across: Extent = [x + from * size, x + to * size];
            blocks.push(createSlab(floorLook, rooms, across, deep, floor));
            walkingSurfaces.push(createFloor(across, deep, floor));
        }
        for (const [from, to] of findRuns(columnCount, (column) => (isInside(row, column) ? squares[row][column] : ''))) {
            const ceiling = ceilings[Number(squares[row][from]) - 1];
            blocks.push(createBlock({ look: ceilingLook, rooms, x: [x + from * size, x + to * size], y: [ceiling, top], z: deep, isPassable: true }));
        }
    }
    // The walls that run from west to east. Each reaches past a corner of the room, and stops short of one that sticks into it
    for (let line = 0; line <= rowCount; line++) {
        for (const [from, to, side] of findRuns(columnCount, (column) => findSide(isInside(line - 1, column), isInside(line, column)))) {
            const row = side === 'high' ? line : line - 1;
            const along: Extent = [
                x + from * size + (isInside(row, from - 1) ? WALL_THICKNESS : -WALL_THICKNESS),
                x + to * size + (isInside(row, to) ? -WALL_THICKNESS : WALL_THICKNESS),
            ];
            const at = z + line * size;
            blocks.push(...createWall({ rooms: wallRooms, axis: 'x', along, lowSide: side === 'high' ? at - WALL_THICKNESS : at, y, look: wallLook }));
        }
    }
    // The walls that run from north to south
    for (let line = 0; line <= columnCount; line++) {
        const at = x + line * size;
        for (const [from, to, side] of findRuns(rowCount, (row) => findSide(isInside(row, line - 1), isInside(row, line)))) {
            const along: Extent = [z + from * size, z + to * size];
            blocks.push(...createWall({
                rooms: wallRooms, axis: 'z', along, lowSide: side === 'high' ? at - WALL_THICKNESS : at, y, look: wallLook,
                openings: openings.filter((opening) => Math.abs(opening.x - at) < 0.01 && opening.along[0] >= along[0] && opening.along[1] <= along[1]),
            }));
        }
    }
    if (stepLook !== undefined) blocks.push(...createStepLines(stepLook));
    return { blocks, walkingSurfaces };

    /** Creates a line along the foot of each step in the ceiling, a little out from the step's face. */
    function createStepLines(look: BlockLook): Block[] {
        const lines: Block[] = [];
        const findCeiling = (row: number, column: number): number => (isInside(row, column) ? Number(squares[row][column]) : 0);
        for (const axis of ['x', 'z'] as const) {
            const [lineCount, placeCount] = axis === 'x' ? [rowCount, columnCount] : [columnCount, rowCount];
            for (let line = 1; line < lineCount; line++) {
                const findStep = (place: number): string => {
                    const [low, high] = axis === 'x' ? [findCeiling(line - 1, place), findCeiling(line, place)] : [findCeiling(place, line - 1), findCeiling(place, line)];
                    return low === 0 || high === 0 || low === high ? '' : `${Math.min(low, high)}${low < high ? '+' : '-'}`;
                };
                for (const [from, to, step] of findRuns(placeCount, findStep)) {
                    const foot = ceilings[Number(step[0]) - 1];
                    const at = (axis === 'x' ? z : x) + line * size;
                    const across: Extent = step[1] === '+' ? [at, at + LINE_WIDTH] : [at - LINE_WIDTH, at];
                    const along: Extent = [(axis === 'x' ? x : z) + from * size, (axis === 'x' ? x : z) + to * size];
                    lines.push(createBlock({ look, rooms, x: axis === 'x' ? along : across, y: [foot, foot + LINE_WIDTH], z: axis === 'x' ? across : along, isPassable: true }));
                }
            }
        }
        return lines;
    }
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

const LINE_WIDTH = 0.04;

/** Returns the side of a wall that faces into the room, or '' where there's no wall between two squares. */
function findSide(isLowInside: boolean, isHighInside: boolean): '' | 'low' | 'high' {
    if (isLowInside === isHighInside) return '';
    return isHighInside ? 'high' : 'low';
}

/** Returns each run of places that are alike, by where it starts, where it ends, and what they are. Places with '' belong to none. */
function findRuns(count: number, findKind: (place: number) => string): [from: number, to: number, kind: string][] {
    const runs: [number, number, string][] = [];
    for (let place = 0; place < count; place++) {
        const kind = findKind(place);
        if (kind === '') continue;
        const last = runs.at(-1);
        if (last !== undefined && last[1] === place && last[2] === kind) last[1] = place + 1;
        else runs.push([place, place + 1, kind]);
    }
    return runs;
}
