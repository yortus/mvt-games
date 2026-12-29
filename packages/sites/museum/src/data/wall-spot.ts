import type { Artwork } from '../artworks';
import type { ArtworkSpot } from './hung-artwork';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** An artwork on a wall, by how far the middle of its picture is from the wall's left end, for someone facing the wall. */
export interface WallSpot {
    readonly artwork: Artwork;
    readonly fromLeft: number;
    /** How tall the picture is, and how high its middle is. A gallery's own height and the usual middle, when they're absent. */
    readonly pictureHeight?: number;
    readonly middleHeight?: number;
}

// ---------------------------------------------------------------------------
// Options
// ---------------------------------------------------------------------------

export interface HangOnWallOptions {
    readonly spots: readonly WallSpot[];
    /** The wall's left end, for someone facing it. */
    readonly leftEnd: { readonly x: number; readonly z: number };
    /** The way the wall faces. */
    readonly facing: number;
    readonly floor: number;
    readonly ceiling: number;
    /** Whether the gallery is dark. Defaults to false. */
    readonly isInTheDark?: boolean;
    /** Whether its floor is polished, and shows its pictures upside down. Defaults to false. */
    readonly hasMirrorFloor?: boolean;
    /** Whether its pictures have gilt frames. Defaults to false. */
    readonly hasGiltFrames?: boolean;
}

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/** Hangs artworks along a wall of a gallery. */
export function hangOnWall({ spots, leftEnd, facing, floor, ceiling, isInTheDark = false, hasMirrorFloor = false, hasGiltFrames = false }: HangOnWallOptions): ArtworkSpot[] {
    return spots.map(({ fromLeft, pictureHeight = PICTURE_HEIGHT, ...spot }) => ({
        ...spot,
        floor,
        ceiling,
        facing,
        pictureHeight,
        isInTheDark,
        isReflected: hasMirrorFloor,
        isGilt: hasGiltFrames,
        x: leftEnd.x + Math.sin(facing) * fromLeft,
        z: leftEnd.z - Math.cos(facing) * fromLeft,
    }));
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Larger than in a corridor, since a gallery's walls are, and there's room to stand back. */
const PICTURE_HEIGHT = 1.5;
