import { FIRST_FLOOR, GALLERIES, LANDING, WALKING_SURFACES, type WalkingSurface } from '../data';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A rectangle on the map, in the map's own pixels. */
export interface MapRect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** One floor, as the map draws it. */
export interface MapFloor {
    readonly name: string;
    /** The middle of its name, from side to side. */
    readonly middleX: number;
    /** Everywhere that a visitor can walk, but for the stairs. Together they make the floor's shape. */
    readonly floors: readonly MapRect[];
    readonly stairs: readonly MapRect[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The map's size. It shows the two floors side by side, with north at the top. */
export const MAP_WIDTH = 900;
export const MAP_HEIGHT = 520;
/** How much of its width each floor has. */
export const MAP_FLOOR_WIDTH = MAP_WIDTH / 2;

const PIXELS_PER_METRE = 9;
/** Where the middle of the atrium is on the map, for each floor. */
const MIDDLE_XS = [220, 680];
const MIDDLE_Y = 284;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns which floor of the map a visitor at this height is on. The landing goes with the floor that its flights climb to. */
export function findMapFloor(height: number): 0 | 1 {
    return height >= LANDING ? 1 : 0;
}

export function toMapX(x: number, mapFloor: 0 | 1): number {
    return MIDDLE_XS[mapFloor] + x * PIXELS_PER_METRE;
}

export function toMapY(z: number): number {
    return MIDDLE_Y + z * PIXELS_PER_METRE;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MAP_FLOORS: readonly MapFloor[] = ([0, 1] as const).map((mapFloor) => {
    const surfaces = WALKING_SURFACES.filter((surface) => findMapFloor(Math.min(surface.northHeight, surface.southHeight)) === mapFloor);
    const isLevel = (surface: WalkingSurface): boolean => surface.northHeight === surface.southHeight;
    return {
        name: mapFloor === 0 ? 'Ground floor' : 'First floor',
        middleX: MIDDLE_XS[mapFloor],
        floors: surfaces.filter(isLevel).map((surface) => createRect(surface, mapFloor)),
        stairs: surfaces.filter((surface) => !isLevel(surface)).map((surface) => createRect(surface, mapFloor)),
    };
});

/** Where each gallery is on the map, in the order of the museum's list. */
export const GALLERY_RECTS: readonly MapRect[] = GALLERIES.map((gallery) => createRect(gallery, gallery.floor >= FIRST_FLOOR ? 1 : 0));

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createRect({ minX, maxX, minZ, maxZ }: Pick<WalkingSurface, 'minX' | 'maxX' | 'minZ' | 'maxZ'>, mapFloor: 0 | 1): MapRect {
    return { x: toMapX(minX, mapFloor), y: toMapY(minZ), width: (maxX - minX) * PIXELS_PER_METRE, height: (maxZ - minZ) * PIXELS_PER_METRE };
}
