import type { VisitorPlace } from '../artworks';
import type { Block } from './block';
import type { Doorway } from './doorway';
import type { ArtworkSpot } from './hung-artwork';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A part of the building that is shown or hidden as one. */
export type RoomId =
    | 'entrance' | 'atrium'
    | 'chaos-corridor' | 'chaos-gallery'
    | 'mathematics-corridor' | 'mathematics-gallery'
    | 'nature-corridor' | 'nature-gallery'
    | 'logic-corridor' | 'logic-gallery'
    | 'night-corridor' | 'night-room'
    | 'painting-corridor' | 'painting-gallery'
    | 'film-corridor' | 'film-gallery'
    | 'seeing-corridor' | 'seeing-gallery';

/** Everything that the building's data says about one room. */
export interface RoomPlan {
    readonly room: Room;
    readonly blocks: readonly Block[];
    readonly walkingSurfaces: readonly WalkingSurface[];
    readonly doorways: readonly Doorway[];
    readonly lamps: readonly Lamp[];
    readonly ceilingPanels: readonly CeilingPanel[];
    readonly plants: readonly FloorSpot[];
    readonly artworks: readonly ArtworkSpot[];
    /** Words on the walls, such as what a gallery is about. */
    readonly wallTexts?: readonly WallText[];
    /** Letters on the walls that point the way. */
    readonly directions?: readonly Direction[];
    /** Places to stand to see something that looks right only from there. Each has footprints on the floor, which point the way to look. */
    readonly viewpoints?: readonly VisitorPlace[];
}

/** The space that a room takes up, for telling which one the visitor is in. */
export interface Room {
    readonly id: RoomId;
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
    readonly minZ: number;
    readonly maxZ: number;
    /** The rooms that can be seen from this one, itself included. */
    readonly visibleRooms: readonly RoomId[];
    /** How the daylight fades in it, on the way to a dark gallery. All of it reaches a room without one. */
    readonly fade?: DaylightFade;
    /** Whether daylight never reaches it. Defaults to false. */
    readonly isDark?: boolean;
}

/**
 * How daylight fades on the way to a dark gallery. It's all there at a
 * place, and gone once the visitor has walked `length` metres from it, along
 * x and then along z.
 */
export interface DaylightFade {
    readonly x: number;
    readonly z: number;
    readonly length: number;
}

/**
 * A surface that the visitor walks on. It's a rectangle, seen from above. A
 * floor is level. A flight of stairs climbs along z, so its north edge and
 * its south edge are at different heights.
 */
export interface WalkingSurface {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly northHeight: number;
    readonly southHeight: number;
}

/** Something that stands on a floor, by the middle of its foot. */
export interface FloorSpot {
    readonly x: number;
    readonly z: number;
    readonly floor: number;
}

/** A light that shines in every direction, which belongs to one room. */
export interface Lamp {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly intensity: number;
    /** How far its light reaches. */
    readonly range: number;
    /** Defaults to a warm white. */
    readonly colour?: number;
}

/** A few sentences on a wall, by the middle of them, on the face of the wall. */
export interface WallText {
    readonly title: string;
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** The way the wall faces. */
    readonly facing: number;
    readonly width: number;
    /** Whether it's a dark card with pale letters, for a dark place. */
    readonly isDark?: boolean;
}

/** A line of letters on a wall that points the way somewhere, by the middle of it, on the face of the wall. */
export interface Direction {
    readonly text: string;
    /** How tall the letters are. */
    readonly size: number;
    readonly x: number;
    readonly y: number;
    readonly z: number;
    /** The way the wall faces. */
    readonly facing: number;
}

/** A panel that glows in a ceiling. It's only a picture of a light, and the lamps do the lighting. */
export interface CeilingPanel {
    readonly x: number;
    /** The height of the ceiling it's in. */
    readonly ceiling: number;
    readonly z: number;
    readonly sizeX: number;
    readonly sizeZ: number;
}
