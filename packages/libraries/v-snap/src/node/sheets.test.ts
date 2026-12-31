import { describe, expect, it } from 'vitest';
import type { RgbaImage } from './png.ts';
import { cropImage, drawSheets, layOutSheets, MAX_SHEET_SIZE, SHEET_GAP, zoomImage } from './sheets.ts';

/** The size of an item that fits a sheet exactly twice each way. */
const HALF = (MAX_SHEET_SIZE - 3 * SHEET_GAP) / 2;

/** Returns which items share each sheet. */
function listIndices(sizes: readonly { width: number; height: number }[]): number[][] {
    return layOutSheets(sizes).map((sheet) => sheet.places.map((place) => place.index));
}

describe('layOutSheets', () => {
    it('fills a row, then the next, then the next sheet', () => {
        const sheets = layOutSheets(Array.from({ length: 5 }, () => ({ width: HALF, height: HALF })));
        const near = SHEET_GAP;
        const far = SHEET_GAP + HALF + SHEET_GAP;
        expect(sheets).toEqual([
            {
                width: MAX_SHEET_SIZE,
                height: MAX_SHEET_SIZE,
                places: [{ index: 0, x: near, y: near }, { index: 1, x: far, y: near }, { index: 2, x: near, y: far }, { index: 3, x: far, y: far }],
            },
            { width: HALF + 2 * SHEET_GAP, height: HALF + 2 * SHEET_GAP, places: [{ index: 4, x: near, y: near }] },
        ]);
    });

    it('starts each row below the tallest item of the row above', () => {
        const [sheet] = layOutSheets([{ width: HALF, height: 10 }, { width: HALF, height: 50 }, { width: HALF, height: 10 }]);
        expect(sheet.places[2]).toEqual({ index: 2, x: SHEET_GAP, y: SHEET_GAP + 50 + SHEET_GAP });
    });

    it('starts a sheet for an item that is too tall for the rest of a row', () => {
        expect(listIndices([{ width: 10, height: HALF }, { width: MAX_SHEET_SIZE - 2 * SHEET_GAP, height: 10 }, { width: 10, height: MAX_SHEET_SIZE - 2 * SHEET_GAP }])).toEqual([[0, 1], [2]]);
    });

    it('gives an item that is larger than a sheet one to itself, even if there is room below it', () => {
        const small = { width: 10, height: 10 };
        expect(listIndices([small, { width: MAX_SHEET_SIZE, height: 10 }, small, small])).toEqual([[0], [1], [2, 3]]);
    });

    it('starts a row for each item, if asked to', () => {
        const small = { width: 10, height: 10 };
        const [sheet] = layOutSheets([small, small], { isRowEach: true });
        expect(sheet.places).toEqual([{ index: 0, x: SHEET_GAP, y: SHEET_GAP }, { index: 1, x: SHEET_GAP, y: SHEET_GAP + 10 + SHEET_GAP }]);
    });
});

describe('drawSheets', () => {
    it('puts a pair side by side, or above each other if a sheet is too narrow for both', () => {
        const drawPair = (width: number): RgbaImage => {
            const cell = { label: numberPixels(1, 1), picture: numberPixels(width, 1) };
            return drawSheets([[cell, cell]], { isRowEach: true })[0].image;
        };
        const beside = drawPair(HALF);
        const above = drawPair(HALF + 1);
        expect(beside.width).toBe(MAX_SHEET_SIZE);
        expect(above.width).toBe(HALF + 1 + 2 * SHEET_GAP);
        expect(above.height).toBeGreaterThan(beside.height);
    });
});

/** Returns an image whose pixels are numbered from 0, in the red channel. */
function numberPixels(width: number, height: number): RgbaImage {
    const pixels = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i++) pixels[i * 4] = i;
    return { width, height, pixels };
}

/** Returns an image's red channel, row by row. */
function readRed(image: RgbaImage | undefined): number[][] {
    if (image === undefined) return [];
    return Array.from({ length: image.height }, (_, row) => Array.from({ length: image.width }, (_, col) => image.pixels[(row * image.width + col) * 4]));
}

describe('cropImage', () => {
    it('returns the part of the image inside the rectangle', () => {
        expect(readRed(cropImage(numberPixels(4, 3), { x: 1, y: 1, width: 2, height: 2 }))).toEqual([[5, 6], [9, 10]]);
    });

    it('stops at the edge of the image', () => {
        expect(readRed(cropImage(numberPixels(4, 3), { x: 3, y: 2, width: 100, height: 100 }))).toEqual([[11]]);
        expect(cropImage(numberPixels(4, 3), { x: 4, y: 0, width: 1, height: 1 })).toBeUndefined();
    });
});

describe('zoomImage', () => {
    it('makes a square of each pixel', () => {
        expect(readRed(zoomImage(numberPixels(2, 2), 2))).toEqual([[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]]);
    });
});
