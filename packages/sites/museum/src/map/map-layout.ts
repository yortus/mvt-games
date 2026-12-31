import { FIRST_FLOOR, type FloorPoint, GALLERIES, listOutline, LOWER_FLOOR, toMuseum, WALKING_SURFACES, type WalkingSurface } from '../data';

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

/** The corners of a shape on the map, in order round its edge: x and y by turns, in the map's own pixels. */
export type MapShape = readonly number[];

/** A line on the map, from one end to the other. */
export type MapLine = readonly [fromX: number, fromY: number, toX: number, toY: number];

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
    /** Everywhere that a visitor can walk. Together they make the floor's shape. */
    readonly shapes: readonly MapShape[];
    /** The edges of the stairs' steps, or enough of them to look like stairs. */
    readonly steps: readonly MapLine[];
}

/** A gallery, as the map draws it. */
export interface MapGallery {
    readonly floor: MapFloorIndex;
    /** Its parts. Together they make its shape. */
    readonly shapes: readonly MapShape[];
    /** What it fits inside. */
    readonly area: MapRect;
    /** The middle of its name. */
    readonly nameX: number;
    readonly nameY: number;
    /** How wide the gallery is where its name is. */
    readonly widthAtName: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The map's size. It shows the ground floor and the first floor side by side, and the lower floor below them, with north at the top. */
export const MAP_WIDTH = 900;
export const MAP_HEIGHT = 640;

const PIXELS_PER_METRE = 6;
const NAME_DEPTH = 30;
/** How far apart the lines are that stand for a flight's steps, in metres. */
const STEP_LENGTH = 0.6;

/** Where each floor goes: its name, its part of the map, and where the middle of the atrium is in it, or would be. */
const PLACES = [
    { name: 'Ground floor', area: { x: 0, y: 0, width: 450, height: 365 }, middleX: 209, middleY: 213 },
    { name: 'First floor', area: { x: 450, y: 0, width: 450, height: 365 }, middleX: 675, middleY: 213 },
    { name: 'Lower floor', area: { x: 225, y: 365, width: 450, height: 275 }, middleX: 491, middleY: 502 },
] as const;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Returns which floor of the map a visitor at this height is on. Half way up the stairs, it's the floor above. */
export function findMapFloor(height: number): MapFloorIndex {
    if (height >= FIRST_FLOOR / 2) return 1;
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
    const { name, area } = PLACES[index];
    const surfaces = WALKING_SURFACES.filter((surface) => findSurfaceFloor(surface) === index);
    return {
        index,
        name,
        area,
        nameX: area.x + area.width / 2,
        nameY: area.y + NAME_DEPTH,
        shapes: surfaces.map((surface) => createShape(surface, index)),
        steps: surfaces.flatMap((surface) => listSteps(surface, index)),
    };
});

/** Where each gallery is on the map, in the order of the museum's list. */
export const MAP_GALLERIES: readonly MapGallery[] = GALLERIES.map(({ floor: height, surfaces, nameSpot }) => {
    const floor = findMapFloor(height);
    const shapes = surfaces.map((surface) => createShape(surface, floor));
    const nameY = toMapY(nameSpot.z, floor);
    return { floor, shapes, area: measureShapes(shapes), nameX: toMapX(nameSpot.x, floor), nameY, widthAtName: measureWidthAt(shapes, nameY) };
});

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Returns the floor that a surface is drawn on. A flight goes with the floor at its foot. */
function findSurfaceFloor({ height, eastRise = 0, southRise = 0 }: WalkingSurface): MapFloorIndex {
    return findMapFloor(Math.min(height, height + eastRise + southRise));
}

function createShape(surface: WalkingSurface, mapFloor: MapFloorIndex): MapShape {
    return listOutline(surface).flatMap(({ x, z }) => [toMapX(x, mapFloor), toMapY(z, mapFloor)]);
}

/** Returns lines across a flight of stairs, square to the way it climbs. A level floor has none. */
function listSteps({ minX, maxX, minZ, maxZ, frame, eastRise = 0, southRise = 0 }: WalkingSurface, mapFloor: MapFloorIndex): MapLine[] {
    if (eastRise === 0 && southRise === 0) return [];
    const [low, high] = eastRise === 0 ? [minZ, maxZ] : [minX, maxX];
    const count = Math.round((high - low) / STEP_LENGTH);
    const from: FloorPoint = { x: 0, z: 0 };
    const to: FloorPoint = { x: 0, z: 0 };
    return Array.from({ length: count + 1 }, (_, i) => {
        const at = low + ((high - low) * i) / count;
        toMuseum(frame, eastRise === 0 ? minX : at, eastRise === 0 ? at : minZ, from);
        toMuseum(frame, eastRise === 0 ? maxX : at, eastRise === 0 ? at : maxZ, to);
        return [toMapX(from.x, mapFloor), toMapY(from.z, mapFloor), toMapX(to.x, mapFloor), toMapY(to.z, mapFloor)] as const;
    });
}

function measureShapes(shapes: readonly MapShape[]): MapRect {
    const all = shapes.flat();
    const xs = all.filter((_, i) => i % 2 === 0);
    const ys = all.filter((_, i) => i % 2 === 1);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Returns how far it is from the leftmost edge to the rightmost one, of all the shapes that reach across `y`. */
function measureWidthAt(shapes: readonly MapShape[], y: number): number {
    const xs = shapes.flatMap((shape) => {
        const crossings: number[] = [];
        for (let i = 0; i < shape.length; i += 2) {
            const [fromX, fromY] = [shape[i], shape[i + 1]];
            const [toX, toY] = [shape[(i + 2) % shape.length], shape[(i + 3) % shape.length]];
            if ((fromY > y) !== (toY > y)) crossings.push(fromX + ((toX - fromX) * (y - fromY)) / (toY - fromY));
        }
        return crossings;
    });
    return Math.max(...xs) - Math.min(...xs);
}
