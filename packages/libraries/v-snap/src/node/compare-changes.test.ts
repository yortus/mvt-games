import { describe, expect, it } from 'vitest';
import { type ChangedPair, compareChanges } from './compare-changes.ts';
import { encodePng, type RgbaImage } from './png.ts';
import { SHEET_GAP } from './sheets.ts';

/** Returns a black image, with some pixels in shades of grey. */
function createImage(size: number, pixels: readonly (readonly [x: number, y: number, grey: number])[] = []): RgbaImage {
    const image = { width: size, height: size, pixels: new Uint8Array(size * size * 4) };
    for (let i = 3; i < image.pixels.length; i += 4) image.pixels[i] = 255;
    for (const [x, y, grey] of pixels) image.pixels.fill(grey, (y * size + x) * 4, (y * size + x) * 4 + 3);
    return image;
}

function createPair(reference: string, before: RgbaImage, after: RgbaImage): ChangedPair {
    const label = createImage(4);
    return { reference, before: encodePng(before), after: encodePng(after), labels: { before: label, after: label, changed: label } };
}

describe('compareChanges', () => {
    it('lists the largest changes first, and new sizes before them', () => {
        const small = createPair('small', createImage(80), createImage(80, [[5, 5, 1]]));
        const large = createPair('large', createImage(80), createImage(80, [[5, 5, 200], [60, 70, 1]]));
        const resized = createPair('resized', createImage(80), createImage(90));
        const { changes } = compareChanges([small, large, resized], { cause: 'browser' });
        expect(changes.map((change) => change.reference)).toEqual(['resized', 'large', 'small']);
        expect(changes[1].pixels).toEqual({ count: 2, maxDelta: 200, rect: { x: 5, y: 5, width: 56, height: 66 } });
    });

    it('shows the largest difference, enlarged, when a few pixels change far apart', () => {
        const { sheets } = compareChanges([createPair('sparse', createImage(400), createImage(400, [[2, 2, 3], [390, 200, 255]]))], { cause: 'browser' });
        const { width, height, pixels } = sheets[0];
        let whiteCount = 0;
        // The label and the outline of a picture aren't white.
        for (let i = 0; i < width * height; i++) if (pixels[i * 4] === 255 && pixels[i * 4 + 1] === 255) whiteCount++;
        expect(whiteCount).toBeGreaterThan(1);
    });

    it('marks the pixels that changed, however little they did', () => {
        const before = createImage(40);
        // The images are grey, so only a mark has any colour.
        const countMarked = (after: RgbaImage): number => {
            const { pixels } = compareChanges([createPair('image', before, after)], { cause: 'browser' }).sheets[0];
            let marked = 0;
            for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > pixels[i + 2] + 100) marked++;
            return marked;
        };
        const one = countMarked(createImage(40, [[5, 5, 1]]));
        expect(one).toBeGreaterThan(1);
        expect(countMarked(createImage(40, [[5, 5, 1], [30, 20, 200]]))).toBe(2 * one);
    });

    it('shows all of a change to the code, and enlarges one that is small', () => {
        const measure = (after: RgbaImage) => compareChanges([createPair('image', createImage(400), after)], { cause: 'code' }).sheets[0].width;
        // Three pictures in a row, with a gap around each
        const whole = 3 * 400 + 4 * SHEET_GAP;
        expect(measure(createImage(400, [[2, 2, 255], [390, 200, 255]]))).toBe(whole);
        expect(measure(createImage(400, [[200, 200, 255], [290, 220, 255]]))).not.toBe(whole);
    });
});
