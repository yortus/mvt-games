// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A way to tile the floor: which tiles, and how many meet at each corner. */
export interface FloorTiling {
    /** How many sides each tile has. */
    readonly sides: number;
    readonly tilesAtCorner: number;
    /**
     * One edge of the tile in the middle of the map. An edge is part of a
     * circle, which works as a mirror: it swaps the tiles on either side of
     * it. This one's middle is at (`mirrorX`, 0), outside the map.
     */
    readonly mirrorX: number;
    readonly mirrorRadius: number;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const FLOOR_TILINGS: readonly FloorTiling[] = [createFloorTiling(5, 4), createFloorTiling(6, 4), createFloorTiling(7, 3), createFloorTiling(8, 3)];

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createFloorTiling(sides: number, tilesAtCorner: number): FloorTiling {
    const cos = Math.cos(Math.PI / tilesAtCorner);
    const sin = Math.sin(Math.PI / sides);
    // With tiles that fit on a flat floor, this would be 0, and the edge would be straight
    const curve = Math.sqrt(cos * cos - sin * sin);
    return { sides, tilesAtCorner, mirrorX: cos / curve, mirrorRadius: sin / curve };
}
