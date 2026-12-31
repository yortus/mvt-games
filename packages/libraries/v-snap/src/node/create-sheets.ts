import type { VisualRect } from '../protocol.ts';
import { compareImages } from './compare.ts';
import { hashImage, type RgbaImage } from './png.ts';
import { type CropRect, cropImage, drawSheets, type SheetPicture, zoomImage } from './sheets.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** A picture for the sheets, with its label. */
export interface LabelledPicture extends SheetPicture {
    /** The picture to show beside it, such as its last version. If it doesn't have one, it's shown alone. */
    readonly beside?: BesidePicture;
}

export interface BesidePicture extends SheetPicture {
    /**
     * Whether a test would pass with this picture as its reference, for one
     * that is. Such a picture may differ a little, as another machine drew it.
     */
    readonly isReference: boolean;
    /** Whether a machine with another shader compiler drew the picture. */
    readonly isAcrossShaderCompilers: boolean;
}

/** How a picture compares with the one beside it. */
export type PictureChange =
    | { readonly outcome: 'unchanged' }
    /** The number of pixels that changed, and the smallest rectangle that holds them. */
    | { readonly outcome: 'pixels'; readonly count: number; readonly rect: VisualRect }
    | { readonly outcome: 'size'; readonly width: number; readonly height: number };

export interface CreatedSheets {
    readonly sheets: readonly { readonly image: RgbaImage; readonly pictures: readonly number[] }[];
    /** How each picture changed, by its position, for those that have one beside them. */
    readonly changes: ReadonlyMap<number, PictureChange>;
    /** A note for each picture that isn't on a sheet, or whose change isn't, by its position. */
    readonly notes: ReadonlyMap<number, string>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** The most pixels that one picture may have on a sheet, once it's enlarged. */
export const MAX_ZOOMED_PIXELS = 16_000_000;

// ---------------------------------------------------------------------------
// Function
// ---------------------------------------------------------------------------

/**
 * Creates the sheets of some pictures, cropped and enlarged. A picture that
 * has another beside it comes after it, and is left out if it's the same.
 * With `isRowEach`, each picture has a row to itself.
 */
export function createSheets(pictures: readonly LabelledPicture[], options: { readonly crop?: CropRect; readonly zoom?: number; readonly isRowEach: boolean }): CreatedSheets {
    const { crop, zoom = 1 } = options;
    const changes = new Map<number, PictureChange>();
    const notes = new Map<number, string>();
    const items: (readonly SheetPicture[])[] = [];
    /** Each item's picture, by its position. */
    const positions: number[] = [];
    pictures.forEach((shown, position) => {
        const { beside } = shown;
        if (beside !== undefined) {
            const change = findChange(beside, shown.picture);
            changes.set(position, change);
            if (change.outcome === 'unchanged') return;
        }
        const parts: RgbaImage[] = [];
        const cells: SheetPicture[] = [];
        for (const { label, picture } of beside === undefined ? [shown] : [beside, shown]) {
            const part = crop === undefined ? picture : cropImage(picture, crop);
            if (part === undefined) notes.set(position, `crop: outside the picture, which is ${picture.width} x ${picture.height}, so it isn't on the sheet`);
            else if (part.width * part.height * zoom * zoom > MAX_ZOOMED_PIXELS) notes.set(position, `zoom: ${part.width * zoom} x ${part.height * zoom} is too large for a sheet, so it isn't on one. Use --crop to choose a part of the picture`);
            else {
                parts.push(part);
                cells.push({ label, picture: zoomImage(part, zoom) });
            }
        }
        // Without a note, two parts that are the same would look like a change that is hard to see.
        if (crop !== undefined && parts.length === 2 && hashImage(parts[0]) === hashImage(parts[1])) notes.set(position, "crop: this part of the picture didn't change");
        if (cells.length === 0) return;
        items.push(cells);
        positions.push(position);
    });
    const sheets = drawSheets(items, { isRowEach: options.isRowEach }).map((sheet) => ({ image: sheet.image, pictures: sheet.items.map((index) => positions[index]) }));
    return { sheets, changes, notes };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** Compares a picture with the one beside it. */
function findChange(beside: BesidePicture, now: RgbaImage): PictureChange {
    const before = beside.picture;
    if (before.width !== now.width || before.height !== now.height) return { outcome: 'size', width: before.width, height: before.height };
    const { changed, exceeded, isClose, changedRect, wholeRect } = compareImages({ expected: before, actual: now, isAcrossShaderCompilers: beside.isAcrossShaderCompilers });
    if (changedRect === undefined || wholeRect === undefined || (beside.isReference && isClose)) return { outcome: 'unchanged' };
    return { outcome: 'pixels', ...(beside.isReference ? { count: exceeded, rect: changedRect } : { count: changed, rect: wholeRect }) };
}
