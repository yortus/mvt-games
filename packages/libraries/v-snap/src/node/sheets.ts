/**
 * The contact sheets that the `v-snap draw` command makes. A sheet shows
 * several pictures at once, in order, each under its label. The pictures
 * fill a row, then the next, and are never shrunk. When a sheet is full,
 * another is started.
 */

import { SHEET_BACKGROUND } from '../shared/index.ts';
import type { RgbaImage } from './png.ts';

// ---------------------------------------------------------------------------
// Interface
// ---------------------------------------------------------------------------

/** One picture of a sheet, with its label, which is an image of its name. */
export interface SheetPicture {
    readonly label: RgbaImage;
    readonly picture: RgbaImage;
}

/** A part of a picture, in the picture's own pixels. */
export interface CropRect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/** Where one item of a sheet is, from the sheet's top left. */
export interface SheetPlace {
    /** The item's position in the list that was laid out. */
    readonly index: number;
    readonly x: number;
    readonly y: number;
}

export interface SheetLayout {
    readonly width: number;
    readonly height: number;
    readonly places: readonly SheetPlace[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/**
 * The most pixels that a sheet has each way. A model shrinks a larger image
 * before it looks at it, so the pixels that it sees are no longer the
 * picture's own.
 */
export const MAX_SHEET_SIZE = 2_000;

/** The space around a sheet's pictures, and between them, in pixels. */
export const SHEET_GAP = 16;

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

/**
 * Returns sheets of some items, in order, each with the positions of its
 * items in the list. An item is one picture, or several to compare, which
 * are side by side, or above each other if a sheet isn't wide enough. With
 * `isRowEach`, each item starts a row.
 */
export function drawSheets(items: readonly (readonly SheetPicture[])[], options: { readonly isRowEach: boolean }): { readonly image: RgbaImage; readonly items: readonly number[] }[] {
    const arranged = items.map(arrangePictures);
    return layOutSheets(arranged, options).map((sheet) => {
        const image = { width: sheet.width, height: sheet.height, pixels: new Uint8Array(sheet.width * sheet.height * 4) };
        new Uint32Array(image.pixels.buffer).fill(BACKGROUND_WORD);
        for (const place of sheet.places) {
            for (const { index, x, y } of arranged[place.index].places) {
                const { label, picture } = items[place.index][index];
                const left = place.x + x;
                const top = place.y + y + label.height + LABEL_GAP;
                copyImage(label, image, left, place.y + y);
                outline(image, { x: left, y: top, width: picture.width, height: picture.height });
                copyImage(picture, image, left, top);
            }
        }
        return { image, items: sheet.places.map((place) => place.index) };
    });
}

/**
 * Lays items of some sizes out on sheets, in order. An item that is too
 * large to share a sheet gets one to itself, which is as large as it needs.
 * With `isRowEach`, each item starts a row.
 */
export function layOutSheets(sizes: readonly { readonly width: number; readonly height: number }[], options: { readonly isRowEach: boolean } = { isRowEach: false }): SheetLayout[] {
    const sheets: SheetLayout[] = [];
    let places: SheetPlace[] = [];
    let width = 0;
    let height = 0;
    /** Where the next item goes, and the bottom of the row that it's in. */
    let x = SHEET_GAP;
    let y = SHEET_GAP;
    let bottom = SHEET_GAP;

    for (let index = 0; index < sizes.length; index++) {
        const size = sizes[index];
        const fits = (left: number, top: number): boolean => left + size.width + SHEET_GAP <= MAX_SHEET_SIZE && top + size.height + SHEET_GAP <= MAX_SHEET_SIZE;
        const isTooLarge = !fits(SHEET_GAP, SHEET_GAP);
        if (places.length > 0 && (options.isRowEach || !fits(x, y))) {
            // The next row, or if it doesn't fit there, the next sheet
            x = SHEET_GAP;
            y = bottom + SHEET_GAP;
            if (!fits(x, y)) finishSheet();
        }
        places.push({ index, x, y });
        bottom = Math.max(bottom, y + size.height);
        width = Math.max(width, x + size.width + SHEET_GAP);
        height = Math.max(height, bottom + SHEET_GAP);
        x += size.width + SHEET_GAP;
        if (isTooLarge) finishSheet();
    }
    if (places.length > 0) finishSheet();
    return sheets;

    function finishSheet(): void {
        sheets.push({ width, height, places });
        places = [];
        width = 0;
        height = 0;
        x = SHEET_GAP;
        y = SHEET_GAP;
        bottom = SHEET_GAP;
    }
}

/** Returns the part of an image that is inside a rectangle, or undefined if the rectangle is outside the image. */
export function cropImage(image: RgbaImage, rect: CropRect): RgbaImage | undefined {
    const left = Math.max(rect.x, 0);
    const top = Math.max(rect.y, 0);
    const width = Math.min(rect.x + rect.width, image.width) - left;
    const height = Math.min(rect.y + rect.height, image.height) - top;
    if (width <= 0 || height <= 0) return undefined;
    const pixels = new Uint8Array(width * height * 4);
    for (let row = 0; row < height; row++) {
        const from = ((top + row) * image.width + left) * 4;
        pixels.set(image.pixels.subarray(from, from + width * 4), row * width * 4);
    }
    return { width, height, pixels };
}

/** Returns an image enlarged by a whole number, with hard edges, so that each pixel becomes a square. */
export function zoomImage(image: RgbaImage, zoom: number): RgbaImage {
    if (zoom === 1) return image;
    const width = image.width * zoom;
    const height = image.height * zoom;
    const from = toWords(image);
    const to = new Uint32Array(width * height);
    for (let row = 0; row < image.height; row++) {
        const start = row * zoom * width;
        for (let col = 0; col < image.width; col++) {
            to.fill(from[row * image.width + col], start + col * zoom, start + (col + 1) * zoom);
        }
        for (let copy = 1; copy < zoom; copy++) to.copyWithin(start + copy * width, start, start + width);
    }
    return { width, height, pixels: new Uint8Array(to.buffer) };
}

// ---------------------------------------------------------------------------
// Internals
// ---------------------------------------------------------------------------

/** The colour of the line around each picture. It's light and the background is dark, so a picture's edge shows whatever its own colours are. */
const OUTLINE_WORD = new Uint32Array(Uint8Array.of(0xb0, 0xb0, 0xb0, 255).buffer)[0];

/** The space between a label and its picture, in pixels. */
const LABEL_GAP = 4;

/** The background's colour, as one pixel's four bytes. */
const BACKGROUND_WORD = new Uint32Array(Uint8Array.of(...SHEET_BACKGROUND, 255).buffer)[0];

/** Returns the size of an item, and where each of its pictures is in it, with its label. */
function arrangePictures(pictures: readonly SheetPicture[]): SheetLayout {
    const sizes = pictures.map(({ label, picture }) => ({ width: Math.max(label.width, picture.width), height: label.height + LABEL_GAP + picture.height }));
    const rowWidth = sizes.reduce((sum, size) => sum + size.width, 0) + (sizes.length - 1) * SHEET_GAP;
    const isRow = rowWidth + 2 * SHEET_GAP <= MAX_SHEET_SIZE;
    const places: SheetPlace[] = [];
    let width = 0;
    let height = 0;
    for (const [index, size] of sizes.entries()) {
        const x = isRow && index > 0 ? width + SHEET_GAP : 0;
        const y = !isRow && index > 0 ? height + SHEET_GAP : 0;
        places.push({ index, x, y });
        width = Math.max(width, x + size.width);
        height = Math.max(height, y + size.height);
    }
    return { width, height, places };
}

/** Returns an image's pixels as words, each of which is one pixel's four bytes. */
function toWords(image: RgbaImage): Uint32Array {
    const { pixels } = image;
    // A view of words has to start at a multiple of 4 bytes.
    const aligned = pixels.byteOffset % 4 === 0 ? pixels : pixels.slice();
    return new Uint32Array(aligned.buffer, aligned.byteOffset, image.width * image.height);
}

/** Fills a rectangle that is a pixel larger on each side than a picture's, which the picture then covers. */
function outline(image: RgbaImage, rect: CropRect): void {
    const words = toWords(image);
    for (let row = rect.y - 1; row <= rect.y + rect.height; row++) {
        words.fill(OUTLINE_WORD, row * image.width + rect.x - 1, row * image.width + rect.x + rect.width + 1);
    }
}

/** Copies an image onto a larger one, with its top left at a position. */
function copyImage(from: RgbaImage, to: RgbaImage, x: number, y: number): void {
    for (let row = 0; row < from.height; row++) {
        const start = row * from.width * 4;
        to.pixels.set(from.pixels.subarray(start, start + from.width * 4), ((y + row) * to.width + x) * 4);
    }
}
