import type { Artwork } from '../artworks';
import { type Block, type BlockLook, createBlock } from './block';
import { findFacing, type Frame, toMuseum } from './frame';
import { type ArtworkSpot, COLUMN_GAP, COLUMN_WIDTH, measureHungWidth } from './hung-artwork';
import type { RoomId, WallText } from './room-plan';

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
    /** Whether each picture has a light of its own. Defaults to true. */
    readonly hasLights?: boolean;
}

export interface HangInCurveOptions extends Omit<HangOnWallOptions, 'leftEnd' | 'facing'> {
    /** The wall's frame, which bends round a circle. */
    readonly frame: Frame;
    readonly rooms: readonly RoomId[];
    /** What the wall is painted with. */
    readonly look: BlockLook;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/** Hangs artworks along a wall of a gallery. */
export function hangOnWall({ spots, leftEnd, facing, floor, ceiling, isInTheDark = false, hasMirrorFloor = false, hasGiltFrames = false, hasLights = true }: HangOnWallOptions): ArtworkSpot[] {
    return spots.map(({ fromLeft, pictureHeight = PICTURE_HEIGHT, ...spot }) => ({
        ...spot,
        floor,
        ceiling,
        facing,
        pictureHeight,
        isInTheDark,
        isReflected: hasMirrorFloor,
        isGilt: hasGiltFrames,
        hasLight: hasLights,
        x: leftEnd.x + Math.sin(facing) * fromLeft,
        z: leftEnd.z - Math.cos(facing) * fromLeft,
    }));
}

/** Hangs artworks along a straight wall that has a frame, on the wall's high side. */
export function hangOnTurnedWall({ frame, ...rest }: Omit<HangOnWallOptions, 'leftEnd' | 'facing'> & { readonly frame: Frame }): ArtworkSpot[] {
    return hangOnWall({ ...rest, leftEnd: { x: frame.x, z: frame.z }, facing: findFacing(frame, 0) });
}

/**
 * Hangs artworks round the inside of a curved wall. A picture is flat, so
 * each one hangs on a flat panel, whose sides meet the wall. Here, a spot's
 * `fromLeft` is to the middle of everything that belongs to the artwork, its
 * label included.
 */
export function hangInCurve({ spots, frame, rooms, look, floor, ceiling, isInTheDark = false, hasMirrorFloor = false, hasGiltFrames = false, hasLights = true }: HangInCurveOptions): { artworks: ArtworkSpot[]; panels: Block[] } {
    const { radius = 0 } = frame;
    const artworks: ArtworkSpot[] = [];
    const panels: Block[] = [];
    for (const { fromLeft, pictureHeight = PICTURE_HEIGHT, middleHeight = MIDDLE_HEIGHT, artwork } of spots) {
        const half = measureHungWidth(artwork, pictureHeight) / 2 + PANEL_MARGIN;
        // How far the wall bends away behind the middle of the panel
        const depth = radius - Math.sqrt(radius * radius - half * half) + 0.01;
        const facing = findFacing(frame, fromLeft);
        const middle = toMuseum(frame, fromLeft, depth, { x: 0, z: 0 });
        // From the middle of the whole to the middle of the picture
        const left = (COLUMN_GAP + COLUMN_WIDTH) / 2;
        artworks.push({
            artwork, floor, ceiling, facing, pictureHeight, middleHeight, isInTheDark, isReflected: hasMirrorFloor, isGilt: hasGiltFrames, hasLight: hasLights,
            x: middle.x - Math.sin(facing) * left, z: middle.z + Math.cos(facing) * left,
        });
        const panelFrame: Frame = { ...middle, turn: facing - Math.PI / 2 };
        const top = middleHeight + pictureHeight / 2 + PANEL_MARGIN * 2;
        const foot = Math.max(0.12, middleHeight - pictureHeight / 2 - PANEL_MARGIN * 2);
        panels.push(createBlock({ look, rooms, frame: panelFrame, x: [-half, half], y: [floor + foot, floor + top], z: [-depth, 0] }));
        if (hasMirrorFloor) panels.push(createBlock({ look, rooms, frame: panelFrame, x: [-half, half], y: [floor - top, floor - foot], z: [-depth, 0], isPassable: true }));
    }
    return { artworks, panels };
}

/** Puts a few sentences on the inside of a curved wall, on a flat panel of their own. Their middle is `along` the wall. */
export function writeInCurve({ frame, along, rooms, look, floor, ...text }: WriteInCurveOptions): { wallText: WallText; panel: Block } {
    const { radius = 0 } = frame;
    const half = text.width / 2 + PANEL_MARGIN;
    const depth = radius - Math.sqrt(radius * radius - half * half) + 0.01;
    const facing = findFacing(frame, along);
    const middle = toMuseum(frame, along, depth, { x: 0, z: 0 });
    return {
        wallText: { ...text, ...middle, y: floor + TEXT_HEIGHT, facing },
        panel: createBlock({ look, rooms, frame: { ...middle, turn: facing - Math.PI / 2 }, x: [-half, half], y: [floor + 0.7, floor + 2.55], z: [-depth, 0] }),
    };
}

export interface WriteInCurveOptions extends Pick<WallText, 'title' | 'text' | 'width' | 'isDark'> {
    /** The wall's frame, which bends round a circle. */
    readonly frame: Frame;
    readonly along: number;
    readonly rooms: readonly RoomId[];
    /** What the wall is painted with. */
    readonly look: BlockLook;
    readonly floor: number;
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Larger than in a corridor, since a gallery's walls are, and there's room to stand back. */
const PICTURE_HEIGHT = 1.5;
const MIDDLE_HEIGHT = 1.6;
/** How high the middle of a few sentences on a wall is. */
const TEXT_HEIGHT = 1.62;
/** How far a panel reaches past the picture and its label. */
const PANEL_MARGIN = 0.1;
