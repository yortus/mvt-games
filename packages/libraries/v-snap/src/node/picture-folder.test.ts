import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createPictureFolder, LAST_SET, type PictureFolder, toFolderName } from './picture-folder.ts';
import type { RgbaImage } from './png.ts';

/** Returns a picture of one pixel, which a test tells from others by its shade. */
function shade(value: number): RgbaImage {
    return { width: 1, height: 1, pixels: Uint8Array.of(value, value, value, 255) };
}

describe('createPictureFolder', () => {
    let root: string;
    let folder: PictureFolder;

    beforeEach(() => {
        root = mkdtempSync(join(tmpdir(), 'vsnap-folder-'));
        folder = createPictureFolder({ root, file: join(root, '.vsnap', 'lever.tsx') });
    });
    afterEach(() => rmSync(root, { recursive: true, force: true }));

    /** Saves pictures by their shades, as a draw of the whole file, or of a file that has the tests named. */
    function draw(shades: Readonly<Record<string, number>>, names: readonly string[] | undefined = Object.keys(shades)): boolean {
        return folder.savePictures(new Map(Object.entries(shades).map(([name, value]) => [name, shade(value)])), { names });
    }

    const readShade = (set: string, name: string): number | undefined => folder.readFromSet(set, name)?.pixels[0];

    it('keeps the pictures from before the latest change in last, however often they are drawn again', () => {
        expect(draw({ up: 1, down: 1 })).toBe(false);
        expect(readShade(LAST_SET, 'up')).toBeUndefined();
        expect(draw({ up: 2, down: 1 })).toBe(true);
        expect(draw({ up: 2, down: 1 })).toBe(false);
        expect([readShade(LAST_SET, 'up'), readShade(LAST_SET, 'down')]).toEqual([1, 1]);
    });

    it('changes last as a whole, so a picture that the latest change missed is the same in it', () => {
        draw({ up: 1, down: 1 });
        draw({ up: 2, down: 1 });
        draw({ up: 2, down: 2 });
        expect([readShade(LAST_SET, 'up'), readShade(LAST_SET, 'down')]).toEqual([2, 1]);
    });

    it('deletes the picture of a test that is gone, and leaves one that was not drawn this time', () => {
        draw({ 'up': 1, 'down': 1, 'half-way': 1 });
        draw({ up: 1 }, ['up', 'down']);
        expect(existsSync(folder.findPicture('down'))).toBe(true);
        expect(existsSync(folder.findPicture('half-way'))).toBe(false);
        // A file that didn't load in full can't say which tests it has.
        folder.savePictures(new Map([['up', shade(1)]]), { names: undefined });
        expect(existsSync(folder.findPicture('down'))).toBe(true);
    });

    it('deletes the frames that a filmstrip no longer draws, and leaves those of one that was not drawn this time', () => {
        draw({ 'pull_0-ms': 1, 'pull_64-ms': 1, 'push_0-ms': 1 }, ['pull', 'push']);
        draw({ 'pull_0-ms': 1, 'pull_48-ms': 1 }, ['pull', 'push']);
        const exists = (name: string): boolean => existsSync(folder.findPicture(name));
        expect(['pull_0-ms', 'pull_48-ms', 'pull_64-ms', 'push_0-ms'].map(exists)).toEqual([true, true, false, true]);
    });

    it('replaces a kept set, or adds to it when only some of the pictures were drawn', () => {
        draw({ up: 1, down: 1 });
        folder.keepSet('first', ['up', 'down'], { isPartial: false });
        draw({ up: 2, down: 2 });
        folder.keepSet('first', ['up'], { isPartial: true });
        expect([readShade('first', 'up'), readShade('first', 'down')]).toEqual([2, 1]);
        folder.keepSet('first', ['up'], { isPartial: false });
        expect(readShade('first', 'down')).toBeUndefined();
        expect(folder.listKeptSets()).toEqual(['first']);
    });

    it('tells a picture called sheet from a sheet', () => {
        draw({ sheet: 1 });
        folder.saveSheet(0, shade(9));
        draw({ sheet: 2 });
        expect(readShade(LAST_SET, 'sheet')).toBe(1);
        expect(existsSync(join(folder.dir, 'sheet.png'))).toBe(false);
    });
});

describe('toFolderName', () => {
    it('names a throwaway file by its stem, and any other file by its path too', () => {
        expect(toFolderName('.vsnap/lever.tsx')).toBe('lever');
        expect(toFolderName('src/hud/visual-tests/hud-view.test.tsx')).toBe('src/hud/visual-tests/hud-view');
    });
});
