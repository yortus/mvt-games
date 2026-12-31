import { describe, expect, it } from 'vitest';
import { createSheets, type LabelledPicture } from './create-sheets.ts';
import type { RgbaImage } from './png.ts';

const SIZE = 40;
const LABEL = createImage(1, 0);

/** Returns a dark square image, with its first `light` pixels of the first row light. */
function createImage(size: number, light: number): RgbaImage {
    const pixels = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) pixels.set(i < light ? [255, 255, 255, 255] : [0, 0, 0, 255], i * 4);
    return { width: size, height: size, pixels };
}

/** Returns a picture beside an earlier one. */
function pair(before: RgbaImage, now: RgbaImage, isReference = false): LabelledPicture {
    return { label: LABEL, picture: now, beside: { label: LABEL, picture: before, isReference, isAcrossShaderCompilers: false } };
}

describe('createSheets', () => {
    it('leaves out a picture that is the same as the one beside it, and keeps one that has nothing beside it', () => {
        const plain = createImage(SIZE, 0);
        const { sheets, changes } = createSheets([pair(plain, plain), pair(plain, createImage(SIZE, 3)), { label: LABEL, picture: plain }], { isRowEach: true });
        expect(sheets.map((sheet) => sheet.pictures)).toEqual([[1, 2]]);
        expect([...changes]).toEqual([
            [0, { outcome: 'unchanged' }],
            [1, { outcome: 'pixels', count: 3, rect: { x: 0, y: 0, width: 3, height: 1 } }],
        ]);
    });

    it('reports a change of size', () => {
        const { changes } = createSheets([pair(createImage(SIZE, 0), createImage(SIZE + 1, 0))], { isRowEach: true });
        expect(changes.get(0)).toEqual({ outcome: 'size', width: SIZE, height: SIZE });
    });

    it('allows a reference image the small differences that a test does, but not an earlier picture', () => {
        const before = createImage(SIZE, 0);
        const now = { ...before, pixels: before.pixels.slice() };
        now.pixels[0] = 1;
        const find = (isReference: boolean): string | undefined => createSheets([pair(before, now, isReference)], { isRowEach: true }).changes.get(0)?.outcome;
        expect(find(true)).toBe('unchanged');
        expect(find(false)).toBe('pixels');
    });

    it('says so when the change is outside the part shown', () => {
        const pictures = [pair(createImage(SIZE, 0), createImage(SIZE, 3))];
        const listNotes = (x: number): string[] => [...createSheets(pictures, { crop: { x, y: 0, width: 10, height: 10 }, isRowEach: true }).notes.values()];
        expect(listNotes(0)).toEqual([]);
        expect(listNotes(20)).toEqual(["crop: this part of the picture didn't change"]);
    });
});
