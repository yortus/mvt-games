import { GALLERIES, LANDING, LOWER_FLOOR, WALKING_SURFACES, type WalkingSurface } from '../data';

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

/** A floor's place in `MAP_FLOORS`: the ground floor, the first floor, and the lower floor. */
export type MapFloorIndex = 0 | 1 | 2;

/** One floor, as the map draws it. */
export interface MapFloor {
    readonly index: MapFloorIndex;
    readonly name: string;
    /** The part of the map that shows this floor, with its name at the top. */
    readonly area: MapRect;
    /** The middle of its name. */
    readonly nameX: number;
    readonly nameY: number;
    /** Everywhere that a visitor can walk, but for the stairs. Together they make the floor's shape. */
    readonly floors: readonly MapRect[];
    readonly stairs: readonly MapRect[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The map's size. It shows the ground floor and the first floor side by side, and the lower floor below them, with north at the top. */
export const MAP_WIDTH = 900;
export const MAP_HEIGHT = 760;

const PIXELS_PER_METRE = 9;
const NAME_DEPTH = 34;

/** Where each floor goes: its name, its part of the map, and where the middle of the atrium is in it, or would be. */
const PLACES = [
    { name: 'Ground floor', area: { x: 0, y: 0, width: 450, height: 520 }, middleX: 220, middleY: 284 },
    { name: 'First floor', area: { x: 450, y: 0, width: 450, height: 520 }, middleX: 680, middleY: 284 },
    { name: 'Lower floor', area: { x: 225, y: 520, width: 450, height: 240 }, middleX: 450, middleY: 536 },
] as const;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns which floor of the map a visitor at this height is on. A landing goes with the floor above it. */
export function findMapFloor(height: number): MapFloorIndex {
    if (height >= LANDING) return 1;
    return height >= LOWER_FLOOR / 2 ? 0 : 2;
}

export function toMapX(x: number, mapFloor: MapFloorIndex): number {
    return PLACES[mapFloor].middleX + x * PIXELS_PER_METRE;
}

export function toMapY(z: number, mapFloor: MapFloorIndex): number {
    return PLACES[mapFloor].middleY + z * PIXELS_PER_METRE;
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export const MAP_FLOORS: readonly MapFloor[] = ([0, 1, 2] as const).map((index) => {
    const { name, area, middleX } = PLACES[index];
    const surfaces = WALKING_SURFACES.filter((surface) => findMapFloor(Math.min(surface.northHeight, surface.southHeight)) === index);
    const isLevel = (surface: WalkingSurface): boolean => surface.northHeight === surface.southHeight;
    return {
        index,
        name,
        area,
        nameX: middleX,
        nameY: area.y + NAME_DEPTH,
        floors: surfaces.filter(isLevel).map((surface) => createRect(surface, index)),
        stairs: surfaces.filter((surface) => !isLevel(surface)).map((surface) => createRect(surface, index)),
    };
});

/** Where each gallery is on the map, in the order of the museum's list. */
export const GALLERY_RECTS: readonly MapRect[] = GALLERIES.map((gallery) => createRect(gallery, findMapFloor(gallery.floor)));

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

function createRect({ minX, maxX, minZ, maxZ }: Pick<WalkingSurface, 'minX' | 'maxX' | 'minZ' | 'maxZ'>, mapFloor: MapFloorIndex): MapRect {
    return { x: toMapX(minX, mapFloor), y: toMapY(minZ, mapFloor), width: (maxX - minX) * PIXELS_PER_METRE, height: (maxZ - minZ) * PIXELS_PER_METRE };
}
