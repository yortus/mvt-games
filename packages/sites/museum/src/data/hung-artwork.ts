import { placeScreen, type ScreenPlacement } from '@mvtjs/site-kit/showcase';
import type { Artwork } from '../artworks';
import type { RoomId } from './room-plan';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** Where an artwork hangs: the middle of its picture on the face of a wall, by where it is on the floor plan. */
export interface ArtworkSpot {
    readonly artwork: Artwork;
    readonly x: number;
    readonly z: number;
    readonly floor: number;
    /** The height of the ceiling, which the picture's light shines from. */
    readonly ceiling: number;
    /** The way the picture faces, out from its wall. */
    readonly facing: number;
    /** How tall the picture is. Defaults to 1.2 m. */
    readonly pictureHeight?: number;
    /** How high the middle of the picture is above the floor. Defaults to 1.6 m. */
    readonly middleHeight?: number;
    /** Whether its label and its controls are beside it. They are, unless this is false, as for something that says all it needs to in its picture. */
    readonly hasColumn?: boolean;
    /** Whether it hangs in a dark gallery, where the picture is what lights the room. */
    readonly isInTheDark?: boolean;
    /** Whether the floor in front of it is polished, and shows it upside down. */
    readonly isReflected?: boolean;
    /** Whether it's in a wide gilt frame, as a painting is, rather than a white mount and a dark frame. */
    readonly isGilt?: boolean;
    /** Whether it has a light of its own over it. It has, unless this is false, as for a picture in a corridor, which the lamps there light. */
    readonly hasLight?: boolean;
}

/** An artwork on a wall, with its label and its controls in a column to the right of its frame. */
export interface HungArtwork extends ArtworkSpot {
    /** Its place in the museum's list of artworks. */
    readonly index: number;
    readonly room: RoomId;
    /** The picture's size on the wall, in metres. */
    readonly pictureWidth: number;
    readonly pictureHeight: number;
    readonly middleHeight: number;
    readonly hasColumn: boolean;
    readonly isInTheDark: boolean;
    readonly isReflected: boolean;
    readonly isGilt: boolean;
    readonly hasLight: boolean;
    /** Everything that belongs to it, from the left of its frame to the right of its label. */
    readonly area: ScreenPlacement;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** How high the middle of a picture hangs, and how tall it is, unless its spot says otherwise. A picture's own shape decides its width. */
const PICTURE_MIDDLE_HEIGHT = 1.6;
const PICTURE_HEIGHT = 1.2;
/** The white mount round a picture, and the frame round that. */
export const MOUNT_WIDTH = 0.05;
export const FRAME_WIDTH = 0.035;
const BORDER = MOUNT_WIDTH + FRAME_WIDTH;
/** How far a picture stands out from its wall. */
export const PICTURE_STANDOFF = 0.05;
/** The column beside the frame: its width, and the gap before it. */
export const COLUMN_WIDTH = 0.62;
export const COLUMN_GAP = 0.12;

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/** Returns how much of a wall an artwork takes up, from the left of its frame to the right of its label. */
export function measureHungWidth(artwork: Artwork, pictureHeight = PICTURE_HEIGHT, hasColumn = true): number {
    return (pictureHeight * artwork.width) / artwork.height + 2 * BORDER + (hasColumn ? COLUMN_GAP + COLUMN_WIDTH : 0);
}

/** Hangs an artwork at its spot. */
export function createHungArtwork(spot: ArtworkSpot, room: RoomId, index: number): HungArtwork {
    const {
        artwork, x, z, floor, facing, pictureHeight = PICTURE_HEIGHT, middleHeight = PICTURE_MIDDLE_HEIGHT, hasColumn = true, isInTheDark = false, isReflected = false, isGilt = false, hasLight = true,
    } = spot;
    const pictureWidth = (pictureHeight * artwork.width) / artwork.height;
    const column = hasColumn ? COLUMN_GAP + COLUMN_WIDTH : 0;
    const width = measureHungWidth(artwork, pictureHeight, hasColumn);
    const height = pictureHeight + 2 * BORDER;
    // The column is on the right of someone looking at the picture, so that's where the middle of the whole moves to
    const right = column / 2;
    return {
        ...spot,
        index,
        room,
        pictureWidth,
        pictureHeight,
        middleHeight,
        hasColumn,
        isInTheDark,
        isReflected,
        isGilt,
        hasLight,
        area: placeScreen({
            x: x + Math.cos(facing) * PICTURE_STANDOFF + Math.sin(facing) * right,
            y: floor + middleHeight,
            z: z + Math.sin(facing) * PICTURE_STANDOFF - Math.cos(facing) * right,
            facing,
            playWidth: width,
            playHeight: height,
            maxWidth: width,
            maxHeight: height,
        }),
    };
}
